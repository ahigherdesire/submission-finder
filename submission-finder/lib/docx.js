// A small Word (.docx) writer: headings, links, code and pictures.
// No dependencies, so it runs in the extension page and in Node for tests.
//
//   buildDocx({ title, subtitle, items }) -> Uint8Array (.docx bytes)
//   items: [{ heading, links: [{ label, url }], code, image, imageNote }]
//   image: { bytes: Uint8Array, width, height, type: "png" | "jpeg" } (pixels)

const enc = new TextEncoder();

// ---------------------------------------------------------------- zip (stored)

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** files: [{ name, data: Uint8Array }] -> zip bytes, no compression. */
export function zip(files) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = f.data;
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);       // version needed
    local.setUint16(6, 0x0800, true);   // UTF-8 names
    local.setUint16(12, 0x21, true);    // date: 1980-01-01
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, data);

    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint16(14, 0x21, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, data.length, true);
    dir.setUint32(24, data.length, true);
    dir.setUint16(28, name.length, true);
    dir.setUint32(42, offset, true);
    central.push(new Uint8Array(dir.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const dirSize = central.reduce((a, c) => a + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, dirSize, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0));
  let at = 0;
  for (const c of all) { out.set(c, at); at += c.length; }
  return out;
}

// ---------------------------------------------------------------- WordprocessingML

const esc = (s) => String(s ?? "")
  // characters XML 1.0 can't hold
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const EMU_PER_PX = 9525;              // at 96 dpi
const MAX_W = Math.round(6.27 * 914400); // A4 text width with 1" margins
const MAX_H = Math.round(8.6 * 914400);

const run = (text, { bold, italic, size, color, font, underline } = {}) => {
  const props = [
    font ? `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>` : "",
    bold ? "<w:b/>" : "",
    italic ? "<w:i/>" : "",
    color ? `<w:color w:val="${color}"/>` : "",
    size ? `<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>` : "",
    underline ? `<w:u w:val="single"/>` : "",
  ].join("");
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
};

const para = (inner, { after = 120, before = 0, keepNext = false, shade } = {}) =>
  `<w:p><w:pPr>${keepNext ? "<w:keepNext/>" : ""}<w:spacing w:before="${before}" w:after="${after}" w:line="240" w:lineRule="auto"/>` +
  `${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ""}</w:pPr>${inner}</w:p>`;

export function buildDocx({ title, subtitle, items }) {
  const rels = [];   // [{ id, type, target, external }]
  const media = [];  // [{ name, data }]
  let docPr = 0;

  const link = (text, url) => {
    const id = `rId${rels.length + 10}`;
    rels.push({ id, type: "hyperlink", target: url, external: true });
    return `<w:hyperlink r:id="${id}" w:history="1">${run(text, { color: "1F5FD6", underline: true, size: 20 })}</w:hyperlink>`;
  };

  const picture = (img) => {
    const ext = img.type === "jpeg" ? "jpeg" : "png";
    const name = `image${media.length + 1}.${ext}`;
    media.push({ name: `word/media/${name}`, data: img.bytes });
    const id = `rId${rels.length + 10}`;
    rels.push({ id, type: "image", target: `media/${name}` });
    let cx = img.width * EMU_PER_PX;
    let cy = img.height * EMU_PER_PX;
    const scale = Math.min(1, MAX_W / cx, MAX_H / cy);
    cx = Math.round(cx * scale);
    cy = Math.round(cy * scale);
    const n = ++docPr;
    return `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:drawing>` +
      `<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>` +
      `<wp:docPr id="${n}" name="Picture ${n}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
      `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>` +
      `<pic:nvPicPr><pic:cNvPr id="${n}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>` +
      `<a:ln w="6350"><a:solidFill><a:srgbClr val="BFBFBF"/></a:solidFill></a:ln></pic:spPr>` +
      `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  };

  const body = [];
  body.push(para(run(title, { bold: true, size: 32 }), { after: 60 }));
  if (subtitle) body.push(para(run(subtitle, { color: "5D6672", size: 20 }), { after: 240 }));

  items.forEach((it, i) => {
    if (i > 0) body.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
    body.push(para(run(it.heading, { bold: true, size: 28 }), { after: 80, keepNext: true }));
    if (it.links?.length) {
      body.push(para(it.links.map((l, k) =>
        (k ? run("   ", { size: 20 }) : "") + run(`${l.label}: `, { size: 20, color: "5D6672" }) + link(l.url, l.url)).join(""), { after: 200 }));
    }
    body.push(para(run("AC code", { bold: true, size: 22 }), { after: 60, keepNext: true }));
    const lines = String(it.code || "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").replace(/\n+$/, "").split("\n");
    if (it.code) {
      lines.forEach((ln, k) => body.push(para(run(ln, { font: "Consolas", size: 17 }),
        { after: k === lines.length - 1 ? 200 : 0, shade: "F4F4F4" })));
    } else {
      body.push(para(run("(The code couldn't be read from the submission page. Paste it here.)", { italic: true, color: "B42318", size: 20 }), { after: 200 }));
    }
    body.push(para(run("AC status", { bold: true, size: 22 }), { after: 60, keepNext: true }));
    body.push(it.image ? picture(it.image)
      : para(run(it.imageNote || "(No screenshot. Add one here.)", { italic: true, color: "B42318", size: 20 })));
  });

  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body.join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;

  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`;

  const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/>${
  rels.map((r) => `<Relationship Id="${r.id}" Type="${R}/${r.type}" Target="${esc(r.target)}"${r.external ? ` TargetMode="External"` : ""}/>`).join("")}</Relationships>`;

  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`;

  return zip([
    { name: "[Content_Types].xml", data: enc.encode(types) },
    { name: "_rels/.rels", data: enc.encode(rootRels) },
    { name: "word/document.xml", data: enc.encode(document) },
    { name: "word/styles.xml", data: enc.encode(styles) },
    { name: "word/_rels/document.xml.rels", data: enc.encode(docRels) },
    ...media,
  ]);
}

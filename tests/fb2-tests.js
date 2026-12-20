import { makeBook } from '../view.js'

const assert = (condition, message) => {
    if (!condition) throw new Error(message)
}

const dataURL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg=='
const xlink = 'http://www.w3.org/1999/xlink'
const xml = (body, cover = '#embedded') => `<?xml version="1.0"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="${xlink}">
  <description><title-info><book-title>Images</book-title>
    <coverpage><image l:href="${cover}"/></coverpage>
  </title-info></description>
  <body><section>${body}</section></body>
  <binary id="embedded" content-type="image/png">${dataURL.split(',')[1]}</binary>
</FictionBook>`
const image = href => `<image l:href="${href}"/>`
const srcs = book => [...book.sections[0].createDocument().querySelectorAll('img')]
    .map(el => el.getAttribute('src'))
const assertPNG = async (blob, label) => {
    assert(blob.type === 'image/png', `${label}: expected image/png`)
    const bitmap = await createImageBitmap(blob)
    try { assert(bitmap.width === 1 && bitmap.height === 1, `${label}: wrong image size`) }
    finally { bitmap.close() }
}

const relative = '../pictures/Cover%20Art.PNG'
const missing = '../pictures/missing.png'
const external = 'https://example.invalid/cover.png'
// text/book.fb2 references pictures/Cover Art.PNG twice and as the cover.
const archive = `UEsDBBQAAAAIAAAAIQAmWVZJagEAAK4CAAANAAAAdGV4dC9ib29rLmZiMqVSXWvCMBR991eUjj2aq87BKmmkf
s+B8wOF7U3bGINtWpJodb9+ScukYzAYy0Nyufece869BHcvSeycqVQ8Fb7bRA23S2p4xENtEr00PToGIJTvHr
TOOgB5niMm+e6kqETyBKYK+xK9M2homQ4lpRN/I+UPKJUMmp7nwSXm4uganYiqUPLMsgnWXMe0zsU+Jdj2qhc
J8pxsGVUYKikcpsZyZvIEc1t24s5B0r3vIgSZcXOSVEHfgu5bjUBqNJ+NXSAYKkSo6kHVSc3IR1eCFQ1LZ3/S
+Af4jiY7GkU0+r1PwpXigqFMsJ9Au3Jldk4v2ySLKeLivI15VE7+RYHbaFCMaibmYiuvDo9892bCCVOhqdB1f
c2o7xY6YDsQvum9LvPGy5ilgTmz1fowXDMbDu3V6wdv9t2PwtXUBoN1PFxslm0xnrc/ngb5JA9GQTAB/n70Jo
uCMl2uH4fyOGWM+b6xVfgx/ipfkXwCUEsDBBQAAAAIAAAAIQA5YQprPwAAAEYAAAAWAAAAcGljdHVyZXMvQ29
2ZXIgQXJ0LlBOR+sM8HPn5ZLiYmBg4PX0cAkC0owgzMEGJOVFj3SCJVwcQyrmJP84f+CDPAMrA+P/zpm2skAJ
Bk9XP5d1TglNAFBLAQIUAxQAAAAIAAAAIQAmWVZJagEAAK4CAAANAAAAAAAAAAAAAACAAQAAAAB0ZXh0L2Jvb
2suZmIyUEsBAhQDFAAAAAgAAAAhADlhCms/AAAARgAAABYAAAAAAAAAAAAAAIABlQEAAHBpY3R1cmVzL0Nvdm
VyIEFydC5QTkdQSwUGAAAAAAIAAgB/AAAACAIAAAAA`
const zip = Uint8Array.from(atob(archive), c => c.charCodeAt(0))
const zipped = await makeBook(new File([zip], 'sample.fb2.zip'))
let src
try {
    const [resolved, repeated, embedded, absent, remote] = srcs(zipped)
    src = resolved
    assert(src.startsWith('blob:'), 'FB2 ZIP image was not resolved to a blob URL')
    assert(repeated === src, 'Repeated image did not reuse its URL')
    await assertPNG(await (await fetch(src)).blob(), 'Archive image')
    await assertPNG(await zipped.getCover(), 'Archive cover')
    assert(embedded === dataURL, 'Embedded image was changed')
    assert(absent === missing, 'Missing archive entry was changed')
    assert(remote === external, 'External URL was changed')
} finally { zipped.destroy() }
await fetch(src).then(
    () => { throw new Error('Archive image URL was not revoked') },
    () => {},
)

const plain = await makeBook(new File([xml(image('#embedded') + image(relative))],
    'sample.fb2'))
try {
    const [embedded, unchanged] = srcs(plain)
    assert(embedded === dataURL, 'Plain FB2 embedded image was changed')
    assert(unchanged === relative, 'Plain FB2 relative URL was changed')
    await assertPNG(await plain.getCover(), 'Plain FB2 cover')
} finally { plain.destroy() }

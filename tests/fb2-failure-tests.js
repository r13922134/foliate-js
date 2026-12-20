import { makeBook } from '../view.js'
import { makeFB2 } from '../fb2.js'

const assert = (condition, message) => {
    if (!condition) throw new Error(message)
}

// book.fb2 and good.png use Deflate; bad.png uses BZIP2.
const archive = `UEsDBBQAAAAIAMZBlF0Gmi8MZwAAAJUAAAAIAAAAYm9vay5mYjJdjksKgCAUAK8SHsBHtFLMRYvuYWUmfl6Y
oN0+KIhoPcwwYrRzthgHRNfU4OPBfU+2nHcOUEqhpaOYDLSMMajeRkekmHA5pTj0bUphgzK68XxLeu2JQVzo
Hg2BP5nUC+CV4YnB50NeUEsDBBQAAAAIAMZBlF05YQprPwAAAEYAAAAIAAAAZ29vZC5wbmfrDPBz5+WS4mJg
YOD19HAJAtKMIMzBBiTlRY90giVcHEMq5iT/OH/ggzwDKwPj/86ZtrJACQZPVz+XdU4JTQBQSwMELgAAAAwA
xkGUXTlhCmt1AAAARgAAAAcAAABiYWQucG5nQlpoOTFBWSZTWbk53jEAAB5v9ONSAhKAAjbhVABIAABAECAA
JAABRADAQKAAVGNGTRgIGRkZPU2hFPSNPU9R6gA2kyNAGOs8KibMAEjAADJLMmhSd3lHGcnOVgihCr9DV8oR
D4dARUBEaWF3JFOFCQuTneMQUEsBAhQDFAAAAAgAxkGUXQaaLwxnAAAAlQAAAAgAAAAAAAAAAAAAAIABAAAA
AGJvb2suZmIyUEsBAhQDFAAAAAgAxkGUXTlhCms/AAAARgAAAAgAAAAAAAAAAAAAAIABjQAAAGdvb2QucG5n
UEsBAi4DLgAAAAwAxkGUXTlhCmt1AAAARgAAAAcAAAAAAAAAAAAAAIAB8gAAAGJhZC5wbmdQSwUGAAAAAAMA
AwChAAAAjAEAAAAA`

export const testUnreadableImage = async (resolveGoodImage = true) => {
    const zip = Uint8Array.from(atob(archive), c => c.charCodeAt(0))
    const book = await makeBook(new File([zip], 'mixed.fbz'))
    try {
        const [good, bad] = [...book.sections[0].createDocument().querySelectorAll('img')]
            .map(el => el.getAttribute('src'))
        assert(bad === 'bad.png', 'Unreadable archive image did not retain its fallback')
        if (resolveGoodImage) {
            assert(good.startsWith('blob:'), 'Readable archive image was not loaded')
            const bitmap = await createImageBitmap(await (await fetch(good)).blob())
            bitmap.close()
        } else assert(good === 'good.png', 'Original archive image fallback changed')
    } finally { book.destroy() }
}

export const testFailedInitialization = async () => {
    const book = new Blob([`<FictionBook xmlns:l="http://www.w3.org/1999/xlink">
        <body><section><image l:href="cover.png"/></section><section/></body>
    </FictionBook>`])
    const failure = new Error('Second section URL could not be created')
    const created = []
    const create = URL.createObjectURL
    let sections = 0
    URL.createObjectURL = blob => {
        if (blob.type === 'application/xhtml+xml' && ++sections === 2) throw failure
        const url = create(blob)
        created.push(url)
        return url
    }
    try {
        const error = await makeFB2(book, () => new Blob(['image'], { type: 'image/png' }))
            .then(book => { book.destroy() }, error => error)
        assert(error === failure && created.length > 0, 'Did not reach partial initialization')
        const released = await Promise.all(created.map(url =>
            fetch(url).then(() => false, () => true)))
        assert(released.every(Boolean), 'FB2 initialization leaked object URLs')
        assert(created.length === 2, 'Did not exercise both image and section URLs')
    } finally {
        URL.createObjectURL = create
        for (const url of created) URL.revokeObjectURL(url)
    }
}

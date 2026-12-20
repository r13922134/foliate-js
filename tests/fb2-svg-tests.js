import { makeBook } from '../view.js'

// Both images reference art/palette#sample.svg; the second selects its blue view.
const archive = `UEsDBBQAAAAIAK9DlF0Zz+KOiAAAAAYBAAANAAAAdGV4dC9ib29rLmZiMqWPOw7CMBBE+5zCMqL1ClI5cl
JQcA8HlsTK+qN4weH2SJEQgZZpn+ZpxpzdhV0MpxgnsXgKuaFWjsypASilqFKrOA9w0FrDQi5MsqvEJqaP
12dnMq6ab7Zy5+2AgppxxlsrlQI7MyRLyIz7Y52tT4QqPwYJ/7R3Pd3xV2HgvcvAurP6kM3x7gVQSwMEFA
AAAAgAr0OUXbS0q/2AAAAA/gAAABYAAABhcnQvcGFsZXR0ZSNzYW1wbGUuc3ZnfY9LDsIwDET3nMIy+8Yy
O5R0wVGg+VgKFLWhzvGhFYsIVXg10rynke28RKj3/JgdplKeZ2NUtdNTN07RMBGZD4GgMpTkkBGSl5jKFh
fxehmrQwICBsb+AM3ZtQcZHF7zyzc4f3Hzw0/+VvaXguTs8BiI9qW6Uf9UotCqdn2rfwNQSwECFAMUAAAA
CACvQ5RdGc/ijogAAAAGAQAADQAAAAAAAAAAAAAAgAEAAAAAdGV4dC9ib29rLmZiMlBLAQIUAxQAAAAIAK
9DlF20tKv9gAAAAP4AAAAWAAAAAAAAAAAAAACAAbMAAABhcnQvcGFsZXR0ZSNzYW1wbGUuc3ZnUEsFBgAA
AAACAAIAfwAAAGcBAAAAAA==`

export const testSVGFragment = async () => {
    const zip = Uint8Array.from(atob(archive), c => c.charCodeAt(0))
    const book = await makeBook(new File([zip], 'colors.fbz'))
    try {
        const sources = [...book.sections[0].createDocument().querySelectorAll('img')]
            .map(el => el.getAttribute('src'))
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d', { willReadFrequently: true })
        for (const [index, expected] of ['255,0,0,255', '0,0,255,255'].entries()) {
            const src = sources[index]
            if (!src?.startsWith('blob:'))
                throw new Error('FB2 ZIP SVG was not resolved to a blob URL')
            const image = new Image()
            image.src = src
            await image.decode()
            context.drawImage(image, 0, 0)
            const actual = String(context.getImageData(0, 0, 1, 1).data)
            if (actual !== expected)
                throw new Error(`FB2 ZIP SVG pixel: expected ${expected}, got ${actual}`)
        }
    } finally { book.destroy() }
}

#!/usr/bin/env python3
"""Every page of a PDF on one sheet, to see the whole manual at a glance before anyone else does.

Usage: contact_sheet.py <manual.pdf> <sheet.png> [--cols 4] [--width 360]
"""
import argparse
import sys


def contact_sheet(pdf_path: str, png_path: str, cols: int = 4, width: int = 360) -> str:
    import pypdfium2 as pdfium
    from PIL import Image, ImageDraw

    doc = pdfium.PdfDocument(pdf_path)
    pages = []
    for page in doc:
        w, _ = page.get_size()
        pages.append(page.render(scale=width / w).to_pil().convert("RGB"))
    gap, label = 16, 22
    cell_w = width
    cell_h = max(p.height for p in pages)
    rows = (len(pages) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (cell_w + gap) + gap, rows * (cell_h + gap + label) + gap), "#8A8F8C")
    draw = ImageDraw.Draw(sheet)
    for i, im in enumerate(pages):
        x = gap + (i % cols) * (cell_w + gap)
        y = gap + (i // cols) * (cell_h + gap + label)
        sheet.paste(im, (x, y))
        draw.text((x, y + cell_h + 5), str(i + 1), fill="white")
    sheet.save(png_path)
    return png_path


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("pdf")
    parser.add_argument("png")
    parser.add_argument("--cols", type=int, default=4)
    parser.add_argument("--width", type=int, default=360)
    args = parser.parse_args(argv)
    print(contact_sheet(args.pdf, args.png, args.cols, args.width))
    return 0


if __name__ == "__main__":
    sys.exit(main())

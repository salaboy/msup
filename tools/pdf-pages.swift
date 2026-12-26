// Turns every page of a PDF into a numbered JPEG (001.jpg, 002.jpg, ...) for
// the book viewer on the About page. macOS only, nothing to install:
//
//   swift tools/pdf-pages.swift static/pdfs/MS-Catalog-v9.pdf static/img/books/ms-catalog [height] [quality]
//
// height is the page height in pixels (default 1400), quality is 0-1 (default 0.8).
import AppKit
import PDFKit

let args = CommandLine.arguments
guard args.count >= 3, let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else {
    FileHandle.standardError.write("usage: swift pdf-pages.swift <in.pdf> <out-dir> [height] [quality]\n".data(using: .utf8)!)
    exit(1)
}
let outDir = URL(fileURLWithPath: args[2])
let height = args.count > 3 ? Double(args[3])! : 1400
let quality = args.count > 4 ? Double(args[4])! : 0.8
try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

for i in 0..<doc.pageCount {
    guard let page = doc.page(at: i) else { continue }
    let box = page.bounds(for: .trimBox)
    let scale = height / Double(box.height)
    let w = Int((Double(box.width) * scale).rounded()), h = Int(height.rounded())
    guard let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h,
                                     bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                                     isPlanar: false, colorSpaceName: .deviceRGB,
                                     bytesPerRow: 0, bitsPerPixel: 0),
          let ctx = NSGraphicsContext(bitmapImageRep: rep) else { exit(1) }
    let cg = ctx.cgContext
    cg.setFillColor(NSColor.white.cgColor)
    cg.fill(CGRect(x: 0, y: 0, width: w, height: h))
    cg.interpolationQuality = .high
    cg.scaleBy(x: scale, y: scale)
    page.draw(with: .trimBox, to: cg)
    let data = rep.representation(using: .jpeg, properties: [.compressionFactor: quality])!
    try data.write(to: outDir.appendingPathComponent(String(format: "%03d.jpg", i + 1)))
}
print("\(doc.pageCount) pages -> \(outDir.path)")

import AppKit
import CoreGraphics
import Foundation

let size: CGFloat = 1024
let outputPath = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "build/icon.png"

let colorSpace = CGColorSpaceCreateDeviceRGB()
guard let ctx = CGContext(
  data: nil,
  width: Int(size),
  height: Int(size),
  bitsPerComponent: 8,
  bytesPerRow: 0,
  space: colorSpace,
  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
) else {
  fatalError("Failed to create CGContext")
}

// macOS squircle-like rounded rect inside 1024x1024 canvas (standard ~100px padding)
let pad: CGFloat = 96
let rect = CGRect(x: pad, y: pad, width: size - pad * 2, height: size - pad * 2)
let cornerRadius: CGFloat = 190
let roundedPath = CGPath(roundedRect: rect, cornerWidth: cornerRadius, cornerHeight: cornerRadius, transform: nil)

// Subtle drop shadow
ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -18), blur: 36, color: CGColor(red: 0, green: 0, blue: 0, alpha: 0.45))
ctx.addPath(roundedPath)
ctx.setFillColor(CGColor(red: 0.08, green: 0.09, blue: 0.12, alpha: 1))
ctx.fillPath()
ctx.restoreGState()

// Clip to rounded background and paint rich obsidian gradient
ctx.saveGState()
ctx.addPath(roundedPath)
ctx.clip()

let bgColors = [
  CGColor(red: 0.07, green: 0.08, blue: 0.11, alpha: 1.0),
  CGColor(red: 0.13, green: 0.14, blue: 0.20, alpha: 1.0)
] as CFArray
if let bgGradient = CGGradient(colorsSpace: colorSpace, colors: bgColors, locations: [0.0, 1.0]) {
  ctx.drawLinearGradient(
    bgGradient,
    start: CGPoint(x: size * 0.2, y: size * 0.9),
    end: CGPoint(x: size * 0.85, y: size * 0.1),
    options: []
  )
}

// Subtle inner hairline border
ctx.addPath(roundedPath)
ctx.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 0.12))
ctx.setLineWidth(6)
ctx.strokePath()

// Subtle radial glow behind Mars orb
let glowCenter = CGPoint(x: size * 0.5, y: size * 0.52)
let glowColors = [
  CGColor(red: 0.98, green: 0.39, blue: 0.24, alpha: 0.34),
  CGColor(red: 0.98, green: 0.39, blue: 0.24, alpha: 0.0)
] as CFArray
if let glowGradient = CGGradient(colorsSpace: colorSpace, colors: glowColors, locations: [0.0, 1.0]) {
  ctx.drawRadialGradient(
    glowGradient,
    startCenter: glowCenter,
    startRadius: 20,
    endCenter: glowCenter,
    endRadius: 340,
    options: []
  )
}

// Back half of tilted orbital ring
ctx.saveGState()
ctx.translateBy(x: size * 0.5, y: size * 0.5)
ctx.rotate(by: -0.36)
let ringRect = CGRect(x: -290, y: -92, width: 580, height: 184)
ctx.setLineWidth(18)
ctx.setStrokeColor(CGColor(red: 1.0, green: 0.72, blue: 0.58, alpha: 0.35))
ctx.strokeEllipse(in: ringRect)
ctx.restoreGState()

// Mars planet orb
let orbRadius: CGFloat = 188
let orbCenter = CGPoint(x: size * 0.5, y: size * 0.5)
let orbRect = CGRect(
  x: orbCenter.x - orbRadius,
  y: orbCenter.y - orbRadius,
  width: orbRadius * 2,
  height: orbRadius * 2
)

ctx.saveGState()
ctx.addEllipse(in: orbRect)
ctx.clip()

let marsColors = [
  CGColor(red: 1.0, green: 0.56, blue: 0.32, alpha: 1.0),
  CGColor(red: 0.92, green: 0.32, blue: 0.21, alpha: 1.0),
  CGColor(red: 0.58, green: 0.14, blue: 0.16, alpha: 1.0)
] as CFArray
if let marsGradient = CGGradient(colorsSpace: colorSpace, colors: marsColors, locations: [0.0, 0.55, 1.0]) {
  ctx.drawRadialGradient(
    marsGradient,
    startCenter: CGPoint(x: orbCenter.x - 65, y: orbCenter.y + 72),
    startRadius: 12,
    endCenter: CGPoint(x: orbCenter.x + 40, y: orbCenter.y - 40),
    endRadius: orbRadius * 1.45,
    options: []
  )
}
ctx.restoreGState()

// Front arc of orbital ring (overlaps bottom-front of Mars orb)
ctx.saveGState()
ctx.translateBy(x: size * 0.5, y: size * 0.5)
ctx.rotate(by: -0.36)
ctx.beginPath()
ctx.addRect(CGRect(x: -340, y: -150, width: 680, height: 150))
ctx.clip()
ctx.setLineWidth(20)
ctx.setStrokeColor(CGColor(red: 1.0, green: 0.86, blue: 0.78, alpha: 0.88))
ctx.strokeEllipse(in: ringRect)
ctx.restoreGState()

// Small orbital satellite dot
let dotCenter = CGPoint(x: size * 0.745, y: size * 0.585)
ctx.setFillColor(CGColor(red: 1.0, green: 0.94, blue: 0.88, alpha: 0.96))
ctx.fillEllipse(in: CGRect(x: dotCenter.x - 16, y: dotCenter.y - 16, width: 32, height: 32))

ctx.restoreGState()

guard let image = ctx.makeImage() else {
  fatalError("Failed to make CGImage")
}

let url = URL(fileURLWithPath: outputPath)
try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
let bitmapRep = NSBitmapImageRep(cgImage: image)
guard let pngData = bitmapRep.representation(using: .png, properties: [:]) else {
  fatalError("Failed to encode PNG")
}
try pngData.write(to: url)
print("Generated icon at \(outputPath)")

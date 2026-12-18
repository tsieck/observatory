// Run from this directory with `swift Icon.swift`. No application window is needed.
// Draw in 1024-point coordinates, with (0,0) in the top left.
import Foundation
import CoreGraphics
import ImageIO

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let rgb = CGColorSpace(name: CGColorSpace.sRGB)!
typealias P = CGPoint
typealias C = CGColor
func color(_ hex: Int, _ alpha: CGFloat = 1) -> C {
    C(colorSpace: rgb, components: [CGFloat((hex >> 16) & 255)/255,
        CGFloat((hex >> 8) & 255)/255, CGFloat(hex & 255)/255, alpha])!
}

extension CGMutablePath {
    func m(_ x: CGFloat, _ y: CGFloat) { move(to: P(x:x, y:y)) }
    func l(_ x: CGFloat, _ y: CGFloat) { addLine(to: P(x:x,y:y)) }
    func c(_ x1: CGFloat, _ y1: CGFloat, _ x2: CGFloat, _ y2: CGFloat, _ x: CGFloat, _ y: CGFloat) {
        addCurve(to: P(x:x, y:y), control1: P(x:x1, y:y1), control2: P(x:x2, y:y2))
    }
}
extension CGContext {
    func paint(_ path: CGPath, _ ink: C) {
        setFillColor(ink)
        addPath(path)
        fillPath()
    }
    func line(_ path: CGPath, _ ink: C, _ width: CGFloat) {
        setStrokeColor(ink); setLineWidth(width)
        addPath(path); strokePath()
    }
    func linear(_ colors: [C], _ from: P, _ to: P) {
        let grad = CGGradient(colorsSpace: rgb, colors: colors as CFArray, locations: nil)!
        drawLinearGradient(grad, start: from, end: to, options: [.drawsBeforeStartLocation,.drawsAfterEndLocation])
    }
    func glow(_ x: CGFloat, _ y: CGFloat, _ rx: CGFloat, _ ry: CGFloat, _ h: Int, _ a: CGFloat) {
        saveGState()
        translateBy(x:x, y:y)
        scaleBy(x:rx, y:ry)
        let grad = CGGradient(colorsSpace: rgb, colors: [color(h,a), color(h,a*0.28), color(h,0)] as CFArray, locations: nil)!
        drawRadialGradient(grad, startCenter: .zero, startRadius: 0, endCenter: .zero, endRadius: 1, options: [])
        restoreGState()
    }
    func dot(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat, _ ink: C) {
        setFillColor(ink)
        fillEllipse(in: CGRect(x:x-r,y:y-r,width:2*r,height:2*r))
    }
}
func tile() -> CGPath {
    // Continuous-curvature corners.
    let p = CGMutablePath()
    p.m(512,100)
    p.c(718,100,782,92,851,147)
    p.c(936,215,924,318,924,512)
    p.c(924,718,932,782,877,851)
    p.c(809,936,706,924,512,924)
    p.c(306,924,242,932,173,877)
    p.c(88,809,100,706,100,512)
    p.c(100,306,92,242,147,173)
    p.c(215,88,318,100,512,100)
    p.closeSubpath()
    return p
}

// Sketch at the largest icon size. Each resolution is rasterized separately.
func path(_ draw: (CGMutablePath) -> Void) -> CGPath {
    let p = CGMutablePath()
    draw(p)
    return p
}
func polygon(_ a: CGFloat...) -> CGPath {
    path { p in
        p.m(a[0],a[1])
        for i in stride(from:2, to:a.count, by:2) { p.l(a[i],a[i+1]) }
    }
}

func draw(_ g: CGContext, size: Int) {
    func fill(_ h: Int, _ p: CGPath, _ a: CGFloat = 1) { g.paint(p,color(h,a)) }
    func edge(_ h: Int, _ w: CGFloat, _ p: CGPath, _ a: CGFloat = 1) { g.line(p,color(h,a),w) }
    func gradient(_ p: CGPath, _ h: [Int], _ x: CGFloat, _ y: CGFloat, _ u: CGFloat, _ v: CGFloat) {
        g.saveGState(); g.addPath(p); g.clip()
        g.linear(h.map { color($0) }, P(x:x,y:y),P(x:u,y:v)); g.restoreGState()
    }
    var seed = UInt32(71235)
    func rand() -> CGFloat {
        seed = seed &* 1664525 &+ 1013904223
        return CGFloat(seed >> 8) / 16777216
    }
    let shape = tile()
    let scale = CGFloat(size)/1024
    let detailed = size >= 128
    g.saveGState()
    g.setShadow(offset: CGSize(width:0,height:-11*scale),blur:24*scale,color:color(0x06132B,0.38))
    fill(0x091934,shape)
    g.restoreGState()
    g.saveGState()
    g.addPath(shape)
    g.clip()
    g.setLineCap(.round)
    g.setLineJoin(.round)

    func oval(_ x: CGFloat, _ y: CGFloat, _ a: CGFloat, _ b: CGFloat) -> CGPath {
        CGPath(ellipseIn: CGRect(x:x-a,y:y-b,width:2*a,height:2*b),transform:nil)
    }
    func box(_ x: CGFloat,_ y: CGFloat,_ w: CGFloat,_ h: CGFloat,_ r: CGFloat) -> CGPath {
        CGPath(roundedRect: CGRect(x:x,y:y,width:w,height:h),cornerWidth:r,cornerHeight:r,transform:nil)
    }
    func shine(_ p:CGPath, _ ink:Int, _ blur:CGFloat, _ opacity:CGFloat) {
        g.saveGState()
        g.setShadow(offset: .zero,blur:blur*scale,color:color(ink,opacity))
        fill(ink,p,opacity)
        g.restoreGState()
    }
    // Twilight at the summit.
    g.linear([color(0x0A1039),color(0x251C66),color(0x653895),color(0xC867A3),color(0xFFC18B)],
            P(x:598,y:101),P(x:575,y:766))
    g.glow(758,211,395,251,0x2F4AB7,0.68)
    g.glow(217,574,311,487,0x6E33D6,0.64)
    g.glow(674,723,395,154,0xFFE686,0.88)
    g.saveGState();g.translateBy(x:385,y:332);g.rotate(by:-0.74)
    g.glow(0,0,630,134,0x7864EA,0.49)
    if detailed {
        for _ in 0..<560 {
            let x=rand()*912-500,y=(rand()+rand()-1)*153
            let r=rand()*rand()*2.6+0.34
            g.dot(x,y,r,color(0xFFD6FD,0.18+rand()*0.59))
        }
    }
    g.restoreGState()
    if detailed {
        for _ in 0..<177 {
            let x=97+rand()*832,y=96+rand()*540,r=rand()*rand()*3.8+0.7
            if r>2.8 {g.glow(x,y,r*5,r*5,0xCEC6FF,0.28)}
            g.dot(x,y,r,color(rand()<0.7 ? 0xCFE9FF:0xFFE0C7,0.37+rand()*0.62))
        }
    }
    func star(_ x:CGFloat,_ y:CGFloat,_ size:CGFloat) {
        g.saveGState();g.translateBy(x:x,y:y);g.scaleBy(x:size/24,y:size/24)
        let p=path {p in
            p.m(0,-24);p.c(3,-6,4,-3,17,0);p.c(5,2,3,6,0,24)
            p.c(-3,6,-5,2,-17,0);p.c(-4,-3,-3,-6,0,-24)
        }
        g.glow(0,0,65,65,0xFFE1DE,0.60)
        shine(p,0xFFFAC9,15,0.93);fill(0xFFFEF1,p)
        g.restoreGState()
    }
    star(219,253,34);star(375,191,18);star(825,456,16);star(852,581,22);star(266,430,11)
    // An illuminated icy moon.
    let moon=oval(761,536,34,34)
    g.glow(760,539,82,71,0xDCACF4,0.86)
    gradient(moon,[0xFFE5DD,0xD595D8,0x643593,0x372972],738,511,776,550)
    edge(0xE8C6FF,3,moon)
    // The orb and rings share one tilted polar axis.
    g.saveGState()
    g.translateBy(x:529,y:343);g.rotate(by:-0.337);g.scaleBy(x:0.942,y:0.942)
    g.glow(-44,-4,370,353,0x8A7BFF,0.78)
    g.glow(-85,-75,221,217,0xF6BBED,0.69)
    func rings(front:Bool) {
        g.saveGState()
        let rect=front ? CGRect(x:-420,y:0,width:840,height:152):CGRect(x:-420,y:-150,width:840,height:150)
        g.clip(to:rect)
        // Paint concentric orbits, leaving the Cassini division open.
        edge(0x9B86F4,77,oval(0,0,343,81),0.33)
        func ring(_ a:CGFloat,_ w:CGFloat,_ c:Int,_ opacity:CGFloat) {
            let p=oval(0,0,a,a*0.24)
            edge(c,w,p,opacity)
        }
        let band=path {p in
            p.addPath(oval(0,0,369,99));p.addPath(oval(0,0,238,53))
        }
        g.saveGState();g.addPath(band);g.clip(using:.evenOdd)
        g.linear([color(0xFFE4BA),color(0xFC9EAD),color(0xE3B8FF),color(0x9B76DB),color(0xFDC0ED)],P(x:-347,y:32),P(x:373,y:42))
        if !front { fill(0x32145C,polygon(-414,-140,414,-140,414,9,-414,9),0.42) }
        ring(286,6,0x6F478C,0.56)
        ring(322,5,0xFFEBBD,0.93)
        ring(335,3,0xFFE1EE,0.71)
        g.restoreGState()
        edge(0xFFE5C3,5,oval(0,0,369,99),0.98)
        edge(0xFFFFDE,6,oval(0,0,241,53),0.90)
        if detailed {
            edge(0xC494F4,4,oval(0,0,214,42),0.69)
            edge(0xD2B8FF,3,oval(0,0,392,109),0.87)
            edge(0xFDE0CC,2,oval(0,0,383,104),0.67)
            edge(0xE9C7FF,2.7,oval(0,0,339,92),0.72)
        }
        if front {
            g.glow(-215,65,184,46,0xFFF3B5,0.52)
            g.glow(244,70,172,34,0x7F77FF,0.39)
        }
        g.restoreGState()
    }
    rings(front:false)
    let globe=oval(0,0,202,202)
    gradient(globe,[0xFEE7FE,0xF9CCEF,0xE59CEE,0xA580E6,0x7143BC,0x251F6C,0x110F40],0,-197,0,194)
    g.saveGState();g.addPath(globe);g.clip()
    // Broken bands of cloud follow the curvature of the planet.
    func stripe(_ v:CGFloat,_ w:CGFloat,_ c:Int,_ a:CGFloat) {
        let curve=41-abs(v*0.112)
        let p=path {p in p.m(-219,v-curve);p.c(-131,v+curve*0.45,131,v+curve*0.45,219,v-curve)}
        edge(c,w,p,a)
    }
    stripe(-126,34,0xFFFDD1,0.60)
    stripe(-106,7,0xF7DDF9,0.90)
    stripe(-77,19,0x985FAF,0.54)
    stripe(-45,31,0xFFCFAC,0.79)
    stripe(-16,10,0xF9DDF8,0.68)
    stripe(20,24,0x8656AE,0.71)
    stripe(38,8,0xF2AAED,0.74)
    stripe(151,12,0xC67DD4,0.47)
    if detailed {
        for _ in 0..<53 {
            stripe(rand()*373-180,rand()*3.6+0.8,0xFFE0EF,rand()*0.23)
        }
        fill(0xFFF1C6,oval(-73,-49,48,10),0.84)
        fill(0xD77C96,oval(-74,-49,30,6),0.8)
    }
    g.glow(-133,-104,198,235,0xFFF3C3,0.77)
    g.glow(149,49,215,307,0x291571,0.84)
    g.glow(137,141,241,223,0x130F4A,0.77)
    let shade=path {p in p.m(39,-203);p.c(150,-134,139,124,-135,161);p.l(-126,242);p.l(243,242);p.l(243,-223)}
    fill(0x160F55,shade,0.43)
    stripe(117,33,0x130B43,0.68)
    g.restoreGState()
    edge(0xEFCDF1,6,globe,0.82)
    edge(0xFFFDE1,10,path{p in p.m(-201,-20);p.c(-193,-111,-112,-202,-4,-202)},0.98)
    rings(front:true)
    g.restoreGState()
    star(675,382,22)
    // The summit stands out against a warm horizon.
    fill(0x925583,polygon(75,651,183,597,237,648,343,680,469,590,563,662,683,615,754,658,847,619,952,665,937,824,87,822))
    fill(0x552C6B,polygon(71,689,198,656,282,699,432,677,465,704,628,627,701,675,757,677,816,705,929,643,941,792,100,815))
    fill(0xF59F9D,polygon(616,654,628,627,636,652,669,683,633,664),0.81)
    fill(0x331E5C,polygon(100,742,265,698,471,724,556,687,659,736,696,721,778,652,813,704,893,677,948,681,958,782,788,850,95,846))
    let summit=path {p in p.m(74,809);p.c(303,694,479,721,630,792);p.c(782,845,834,742,953,760);p.l(959,950);p.l(68,950)}
    gradient(summit,[0x1B1744,0x070F2A],275,740,275,923)
    edge(0xC27194,4,summit,0.74)
    if detailed {
        for _ in 0..<44 {
            let x=665+rand()*286, y=826-(x-665)*0.22,r=rand()*56+19
            fill(0x0A1230,polygon(x-r*0.24,y,x-r*0.11,y-r*0.51,x-r*0.15,y-r*0.46,
                x,y-r,x+r*0.14,y-r*0.46,x+r*0.08,y-r*0.46,x+r*0.2,y+2))
        }
    }
    // A telescope projects through the opening in the copper and enamel dome.
    let dome=path {p in
        p.m(244,690);p.c(244,512,524,513,524,690);p.closeSubpath()
    }
    gradient(dome,[0x46397A,0x7E78C3,0xE6B2ED,0xFFEAB1],260,693,511,641)
    edge(0x1D1844,9,dome)
    edge(0x321756,4,path{p in p.m(265,678);p.c(268,590,330,558,362,558)},0.7)
    let aperture=path {p in p.m(345,558);p.c(392,540,415,556,437,562);p.c(471,585,490,634,489,679)
        p.l(399,679);p.c(408,590,368,571,345,558)}
    fill(0x150D36,aperture)
    g.saveGState();g.translateBy(x:433,y:641);g.rotate(by:-0.56);g.scaleBy(x:0.87,y:0.93)
    let tube=box(-10,-18,154,36,7)
    edge(0x191338,10,tube);gradient(tube,[0xFFDD9B,0xC892BB,0x674681,0x382752],0,-17,0,17)
    gradient(box(117,-28,45,56,6),[0x241544,0x5C4778,0x180F29],121,-28,121,28)
    edge(0xFFF8BB,7,polygon(159,-26,159,26))
    g.restoreGState()
    fill(0x130E2B,box(220,672,324,27,10))
    let silo=box(247,699,273,65,1)
    gradient(silo,[0x201945,0x423265,0x7C4D7D,0xF3A891],244,712,526,713)
    edge(0x211638,6,silo)
    edge(0xFEB0AA,4,polygon(233,686,534,686))
    for x:CGFloat in [267,305,343,381,419,457] {
        let window=box(x,711,22,28,4)
        shine(window,0xFF9D49,19,0.98)
        gradient(window,[0xFFFBC0,0xFFAA39],x,712,x,740)
    }
    g.glow(386,734,158,71,0xFF7537,0.29)
    fill(0x0B0E2B,box(222,752,324,24,9))
    // Lamplit switchbacks curve down the hill.
    let road=path {p in p.m(423,770);p.c(424,816,656,744,652,818);p.c(650,864,517,849,510,941);p.l(401,941);p.c(415,821,628,853,626,818);p.c(624,782,398,823,407,771)}
    gradient(road,[0xFCCC89,0xB8699D,0x613982,0x121839],412,775,455,935)
    if detailed {
        for (x,y) in [(433,794),(506,803),(608,800),(621,841),(518,865),(442,901)] {
            let a=CGFloat(x),b=CGFloat(y)
            g.glow(a,b,29,27,0xFF7A36,0.71)
            g.dot(a,b,4,color(0xFFF693))
        }
    }
    edge(0xFFE0FA,8,shape,0.19)
    g.restoreGState()
}
func menuIcon() throws {
    var rect = CGRect(x:0,y:0,width:18,height:18)
    guard let g = CGContext(root.appendingPathComponent("Menu.pdf") as CFURL,
                            mediaBox:&rect,nil) else {throw CocoaError(.fileWriteUnknown)}
    g.beginPDFPage(nil)
    g.translateBy(x:0,y:18)
    g.scaleBy(x:1,y:-1)
    g.setFillColor(color(0));g.setLineCap(.round)
    func box(_ x: CGFloat,_ y: CGFloat,_ w: CGFloat,_ h: CGFloat,_ r: CGFloat) -> CGPath {
        CGPath(roundedRect: CGRect(x:x,y:y,width:w,height:h),cornerWidth:r,cornerHeight:r,transform:nil)
    }
    g.translateBy(x:9,y:9);g.rotate(by:-0.46)
    let globe=CGPath(ellipseIn:CGRect(x:-6.3,y:-6.3,width:12.6,height:12.6),transform:nil)
    let orbit=CGPath(ellipseIn:CGRect(x:-8.92,y:-3.1,width:17.84,height:6.2),transform:nil)
    g.line(orbit,color(0),1.60)
    g.saveGState();g.addPath(globe);g.clip()
    g.paint(path {p in
        p.m(-7,0.6);p.c(-4.5,1.4,4.5,1.4,7,0.6);p.l(7,-7);p.l(-7,-7)
    },color(0))
    g.paint(path {p in
        p.m(-7,4.0);p.c(-4,5.33,4,5.33,7,4.0);p.l(7,7);p.l(-7,7)
    },color(0))
    g.restoreGState()
    g.endPDFPage();g.closePDF()
}
// Package each point size at both display scales as a PNG inside the ICNS.
func chunk(_ code: String, _ body: Data) -> Data {
    var result = Data(code.utf8)
    var size = UInt32(body.count + 8).bigEndian
    withUnsafeBytes(of: &size) { result.append(contentsOf: $0) }
    result.append(body)
    return result
}

try menuIcon()
var images = Data()
for (points, normal, retina) in [(16, "icp4", "ic11"), (32, "icp5", "ic12"),
                                (128, "ic07", "ic13"), (256, "ic08", "ic14"),
                                (512, "ic09", "ic10")] {
    for code in [normal, retina] {
        let size = points * (code == retina ? 2 : 1)
        let ctx = CGContext(data:nil,width:size,height:size,bitsPerComponent:8,bytesPerRow:0,
                            space:rgb,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
        ctx.translateBy(x:0,y:CGFloat(size))
        ctx.scaleBy(x:CGFloat(size)/1024,y:-CGFloat(size)/1024)
        draw(ctx,size:size)
        let png = NSMutableData()
        let dest = CGImageDestinationCreateWithData(png,"public.png" as CFString,1,nil)!
        CGImageDestinationAddImage(dest,ctx.makeImage()!,nil)
        precondition(CGImageDestinationFinalize(dest))
        images.append(chunk(code,png as Data))
    }
}
try chunk("icns",images).write(to:root.appendingPathComponent("Observatory.icns"),options:.atomic)

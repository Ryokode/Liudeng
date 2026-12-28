import AppKit
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers
// All vector shapes are drawn at the required backing scale, including the 16pt icon.
@main @MainActor
struct WindowIcon {
  static func main() throws{
    let dir=URL(fileURLWithPath:CommandLine.arguments[1])
    try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
    for size in (CommandLine.arguments.contains("--ios") ? [60,76,83,90] : [16,32,128,256,512]){
      for scale in 1...2{
        let edge=size*scale
        let space=CGColorSpace(name: CGColorSpace.sRGB)!
        let alpha: CGImageAlphaInfo = CommandLine.arguments.contains("--ios") ? .noneSkipLast : .premultipliedLast
        let c=CGContext(data:nil,width:edge,height:edge,bitsPerComponent:8,bytesPerRow:edge*4,space:space,bitmapInfo:alpha.rawValue)!
        let f=CGFloat(edge)/1024
        c.scaleBy(x:f,y:f)
        c.translateBy(x:0,y:1024);c.scaleBy(x:1,y:-1)
        func point(_ x:Double,_ y:Double)->CGPoint{CGPoint(x:x,y:y)}
        func colour(_ rgb:Int,_ a:Double=1)->CGColor {
          CGColor(red:Double((rgb>>16)&255)/255,green:Double((rgb>>8)&255)/255,blue:Double(rgb&255)/255,alpha:a)
        }
        if CommandLine.arguments.contains("--ios"){ c.setFillColor(colour(0x182b50)); c.fill(CGRect(x:0,y:0,width:1024,height:1024)) }
        func dot(_ x:Double,_ y:Double,_ rx:Double,_ ry:Double,_ color:CGColor){
          c.setFillColor(color);c.fillEllipse(in:CGRect(x:x-rx,y:y-ry,width:2*rx,height:2*ry))
        }
        func stroke(_ path:CGPath,_ w:Double,_ color:CGColor){
          c.addPath(path);c.setStrokeColor(color);c.setLineCap(.round);c.setLineJoin(.round);c.setLineWidth(w);c.strokePath()
        }
        func fill(_ path:CGPath,_ color:CGColor){c.addPath(path);c.setFillColor(color);c.fillPath()}
        let tile=CGPath(roundedRect:CGRect(x:100,y:100,width:824,height:824),cornerWidth:192,cornerHeight:192,transform:nil)
        c.saveGState()
        c.setShadow(offset:CGSize(width:0,height:-14),blur:28,color:colour(0x10213c,0.34))
        fill(tile,colour(0x182b54));c.restoreGState()
        c.addPath(tile);c.clip()
        let blue=CGGradient(colorsSpace:space,colors:[colour(0x132958),colour(0x445a9b),colour(0x8694c9)] as CFArray,locations:[0,0.62,1])!
        c.drawLinearGradient(blue,start:point(290,100),end:point(580,923),options:[.drawsBeforeStartLocation,.drawsAfterEndLocation])
        let warm=CGGradient(colorsSpace:space,colors:[colour(0xffcb82,0.72),colour(0xffbc68,0.27),colour(0xffbb54,0)] as CFArray,locations:[0,0.38,1])!
        c.drawRadialGradient(warm,startCenter:point(308,431),startRadius:12,endCenter:point(308,431),endRadius:359,options:[])
        // desk, lamp
        let table=CGMutablePath();table.addRect(CGRect(x:90,y:732,width:860,height:220))
        fill(table,colour(0x1d315a))
        let stem=CGMutablePath();stem.move(to:point(330,439));stem.addLine(to:point(330,720))
        stroke(stem,32,colour(0xd4965a));dot(330,735,111,22,colour(0xd79459))
        let shade=CGMutablePath()
        shade.move(to:point(237,295));shade.addQuadCurve(to:point(258,275),control:point(243,275))
        shade.addQuadCurve(to:point(402,275),control:point(330,267))
        shade.addQuadCurve(to:point(423,295),control:point(417,275))
        shade.addLine(to:point(493,488));shade.addQuadCurve(to:point(485,502),control:point(498,502))
        shade.addLine(to:point(175,502));shade.addQuadCurve(to:point(167,488),control:point(162,502));shade.closeSubpath()
        fill(shade,colour(0xffcb70));dot(330,501,164,19,colour(0xffedac))
        // tilted crescent
        let moon=CGMutablePath()
        moon.move(to:point(654,210))
        moon.addCurve(to:point(783,344),control1:point(641,314),control2:point(720,359))
        moon.addCurve(to:point(654,210),control1:point(693,494),control2:point(480,315))
        fill(moon,colour(0xffefbf))
        if edge>24 {
          for (x,y,r) in [(524.0,246.0,24.0),(790,450,31),(581,465,14),(758,230,14),(530,391,12)]{
            let p=CGMutablePath()
            p.move(to:point(x-r,y));p.addQuadCurve(to:point(x,y-r*1.4),control:point(x,y));p.addQuadCurve(to:point(x+r,y),control:point(x,y))
            p.addQuadCurve(to:point(x,y+r*1.4),control:point(x,y));p.addQuadCurve(to:point(x-r,y),control:point(x,y));fill(p,colour(0xffefc7))
          }
        }
        // Sleeping cat and paws
        dot(609,757,241,37,colour(0x192846,0.58))
        let cat=CGMutablePath()
        cat.move(to:point(421,611));cat.addQuadCurve(to:point(435,504),control:point(417,528))
        cat.addQuadCurve(to:point(535,563),control:point(469,505))
        cat.addQuadCurve(to:point(686,563),control:point(604,546))
        cat.addQuadCurve(to:point(780,508),control:point(747,504))
        cat.addQuadCurve(to:point(788,637),control:point(804,542))
        cat.addCurve(to:point(607,757),control1:point(837,757),control2:point(704,757))
        cat.addCurve(to:point(421,611),control1:point(470,757),control2:point(371,742))
        fill(cat,colour(0xf4f3fe))
        for x in [501.0,660.0]{
          let eye=CGMutablePath();eye.move(to:point(x,650));eye.addQuadCurve(to:point(x+54,650),control:point(x+25,681))
          stroke(eye,15,colour(0x424461))
        }
        dot(608,687,17,10,colour(0xea9397))
        dot(497,747,66,34,colour(0xdadbf2));dot(716,747,66,34,colour(0xdadbf2))
        stroke(tile,8,colour(0xdde9ff,0.23))
        let file=dir.appendingPathComponent("icon_\(size)x\(size)"+(scale==2 ? "@2x":"")+".png")
        guard let img=c.makeImage(),let dest=CGImageDestinationCreateWithURL(file as CFURL,UTType.png.identifier as CFString,1,nil)
          else {throw CocoaError(.fileWriteUnknown)}
        CGImageDestinationAddImage(dest,img,nil);guard CGImageDestinationFinalize(dest) else {throw CocoaError(.fileWriteUnknown)}
      }
    }
  }
}

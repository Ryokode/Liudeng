import AppKit
@main @MainActor
struct LiudengApp {
    static func main(){
        let application = NSApplication.shared
        let room = RoomController()
        application.delegate=room
        #if LD_CHECK
        application.setActivationPolicy(.accessory)
        #else
        application.setActivationPolicy(.regular)
        #endif
        withExtendedLifetime(room){application.run()}
    }
}

// PKMN Wallpaper: a pixel art wallpaper for macOS.
import AppKit
import WebKit
import ServiceManagement
import IOKit.ps
import CoreAudio

/// Borderless windows refuse keyboard focus by default; fishing mode needs it for Esc.
final class TankWindow: NSWindow {
    override var canBecomeKey: Bool { true }
}
final class TankView: WKWebView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    var fishing: NSWindow?
    var windows: [NSWindow] = []
    var displays: [ObjectIdentifier: CGDirectDisplayID] = [:]
    var item: NSStatusItem!
    let defaults = UserDefaults.standard
    var paused = false
    var wasOnBattery = false
    var soundOn = false
    var ticks = 0
    let waters = [("reef", "Reef"), ("deep", "Deep sea"), ("lagoon", "Sunset lagoon"), ("kelp", "Kelp forest"), ("arctic", "Arctic"), ("volcano", "Volcano"), ("xmas", "Christmas"), ("village", "Christmas village"), ("magma", "Magma Valley"), ("newyear", "Times Square"), ("wreck", "Shipwreck"), ("route", "Route"), ("lavender", "Lavender Town")]

    func applicationDidFinishLaunching(_ note: Notification) {
        defaults.register(defaults: ["water": "reef", "clock": true, "count": 30, "batteryPause": true, "windowPause": true, "react": true, "feed": true, "fps": 60])
        wasOnBattery = onBattery
        Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [weak self] _ in self?.sense() }
        item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        item.button?.image = NSImage(systemSymbolName: "fish.fill", accessibilityDescription: "PKMN Wallpaper")
        rebuildMenu()
        rebuildWindows()
        NSEvent.addGlobalMonitorForEvents(matching: .leftMouseDown) { [weak self] _ in self?.feed() }
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged), name: NSApplication.didChangeScreenParametersNotification, object: nil)
        Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in self?.apply() }
    }

    /// macOS posts this in bursts, and for changes that don't matter here (HDR, refresh rate), so wait for it to settle.
    @objc func screensChanged() {
        NSObject.cancelPreviousPerformRequests(withTarget: self, selector: #selector(rebuildWindows), object: nil)
        perform(#selector(rebuildWindows), with: nil, afterDelay: 1)
    }

    /// One window per display. A display that is still connected keeps its aquarium running; only new ones get a new page.
    @objc func rebuildWindows() {
        var spare = windows
        windows = NSScreen.screens.map { screen in
            let id = (screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.uint32Value ?? 0
            if let i = spare.firstIndex(where: { displays[ObjectIdentifier($0)] == id }) {
                let w = spare.remove(at: i)
                if w.frame != screen.frame { w.setFrame(screen.frame, display: true) }
                return w
            }
            let w = makeWindow(screen)
            displays[ObjectIdentifier(w)] = id
            return w
        }
        for w in spare {
            if w === fishing { fishing = nil; rebuildMenu() }
            displays[ObjectIdentifier(w)] = nil
            (w.contentView as? WKWebView)?.configuration.userContentController.removeScriptMessageHandler(forName: "fishing")
            w.close()
        }
    }

    func makeWindow(_ screen: NSScreen) -> NSWindow {
        let w = TankWindow(contentRect: screen.frame, styleMask: .borderless, backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false
        w.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)))
        w.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        w.ignoresMouseEvents = true
        w.backgroundColor = .black
        let config = WKWebViewConfiguration()
        Self.uncapFrameRate(config.preferences)
        config.userContentController.add(self, name: "fishing")
        let web = TankView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: config)
        web.navigationDelegate = self
        let dir = Bundle.main.resourceURL!
        web.loadFileURL(dir.appendingPathComponent("index.html"), allowingReadAccessTo: dir)
        w.contentView = web
        w.setFrame(screen.frame, display: true)
        w.orderFront(nil)
        return w
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    /// WebKit holds pages to about 60 frames a second unless this (private) feature is switched off.
    static func uncapFrameRate(_ prefs: WKPreferences) {
        let cls: AnyObject = WKPreferences.self, list = NSSelectorFromString("_features"), set = NSSelectorFromString("_setEnabled:forFeature:")
        guard cls.responds(to: list), prefs.responds(to: set),
              let features = cls.perform(list)?.takeUnretainedValue() as? [NSObject],
              let cap = features.first(where: { ($0.value(forKey: "key") as? String) == "PreferPageRenderingUpdatesNear60FPSEnabled" }) else { return }
        typealias Fn = @convention(c) (AnyObject, Selector, Bool, AnyObject) -> Void
        unsafeBitCast(prefs.method(for: set), to: Fn.self)(prefs, set, false, cap)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { apply() }

    var onBattery: Bool {
        guard let info = IOPSCopyPowerSourcesInfo()?.takeRetainedValue(),
              let type = IOPSGetProvidingPowerSourceType(info)?.takeUnretainedValue() else { return false }
        return (type as String) == kIOPSBatteryPowerValue
    }

    var soundPlaying: Bool {
        var device = AudioObjectID(0), size = UInt32(MemoryLayout<AudioObjectID>.size)
        var address = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultOutputDevice, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &address, 0, nil, &size, &device) == noErr else { return false }
        var running = UInt32(0)
        size = UInt32(MemoryLayout<UInt32>.size)
        address.mSelector = kAudioDevicePropertyDeviceIsRunningSomewhere
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &running) == noErr else { return false }
        return running != 0
    }

    /// Displays that have another app's window open on them. Menus, the Dock and slivers hanging over from another screen don't count.
    var coveredDisplays: Set<CGDirectDisplayID> {
        guard defaults.bool(forKey: "windowPause"),
              let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { return [] }
        var covered = Set<CGDirectDisplayID>()
        let me = ProcessInfo.processInfo.processIdentifier
        for info in list {
            guard (info[kCGWindowLayer as String] as? Int) == 0,
                  (info[kCGWindowOwnerPID as String] as? Int32) != me,
                  (info[kCGWindowAlpha as String] as? Double ?? 1) > 0.05,
                  let dict = info[kCGWindowBounds as String] as? NSDictionary,
                  let bounds = CGRect(dictionaryRepresentation: dict) else { continue }
            for id in displays.values {
                let part = bounds.intersection(CGDisplayBounds(id))
                if !part.isNull, part.width >= 200, part.height >= 150 { covered.insert(id) }
            }
        }
        return covered
    }
    var covered = Set<CGDirectDisplayID>()
    func isCovered(_ w: NSWindow) -> Bool { displays[ObjectIdentifier(w)].map(covered.contains) ?? false }

    func sense() {
        ticks += 1
        let react = defaults.bool(forKey: "react")
        if ticks % 5 == 0 {
            let now = coveredDisplays
            if now != covered { covered = now; apply() }
        }
        if ticks % 10 == 0 {
            soundOn = react && soundPlaying
            let battery = onBattery
            if wasOnBattery, !battery {
                apply()
                if react { windows.forEach { ($0.contentView as? WKWebView)?.evaluateJavaScript("window.plugged && plugged()", completionHandler: nil) } }
            }
            wasOnBattery = battery
        }
        if paused || (defaults.bool(forKey: "batteryPause") && wasOnBattery) { return }
        let mouse = NSEvent.mouseLocation
        for w in windows where w.occlusionState.contains(.visible) && !isCovered(w) {
            let inside = react && w.frame.contains(mouse)
            let x = inside ? Int(mouse.x - w.frame.minX) : -1, y = inside ? Int(w.frame.maxY - mouse.y) : -1
            (w.contentView as? WKWebView)?.evaluateJavaScript("window.setMac && setMac(\(x), \(y), \(soundOn))", completionHandler: nil)
        }
    }

    /// Drops food where the user clicked, but only for clicks that land on the desktop itself.
    func feed() {
        guard defaults.bool(forKey: "feed"), fishing == nil, !paused, !(defaults.bool(forKey: "batteryPause") && wasOnBattery) else { return }
        let mouse = NSEvent.mouseLocation
        let number = NSWindow.windowNumber(at: mouse, belowWindowWithWindowNumber: 0)
        if number > 0,
           let info = (CGWindowListCopyWindowInfo(.optionIncludingWindow, CGWindowID(number)) as? [[String: Any]])?.first,
           let layer = info[kCGWindowLayer as String] as? Int,
           layer > Int(CGWindowLevelForKey(.desktopIconWindow)) { return }
        guard let w = windows.first(where: { $0.frame.contains(mouse) }) else { return }
        (w.contentView as? WKWebView)?.evaluateJavaScript("window.feed && feed(\(Int(mouse.x - w.frame.minX)), \(Int(w.frame.maxY - mouse.y)))", completionHandler: nil)
    }

    /// Fishing brings the aquarium on the screen under the pointer to the front and lets it take clicks.
    @objc func toggleFishing() {
        if fishing != nil { stopFishing(); return }
        let mouse = NSEvent.mouseLocation
        guard let w = windows.first(where: { $0.frame.contains(mouse) }) ?? windows.first else { return }
        paused = false
        fishing = w
        w.level = .floating
        w.ignoresMouseEvents = false
        NSApp.activate(ignoringOtherApps: true)
        w.makeKeyAndOrderFront(nil)
        w.makeFirstResponder(w.contentView)
        changed()
        (w.contentView as? WKWebView)?.evaluateJavaScript("Fishing.set(true)", completionHandler: nil)
    }

    func stopFishing() {
        guard let w = fishing else { return }
        fishing = nil
        (w.contentView as? WKWebView)?.evaluateJavaScript("Fishing.set(false)", completionHandler: nil)
        w.ignoresMouseEvents = true
        w.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)))
        NSApp.hide(nil)
        NSApp.unhideWithoutActivation()
        changed()
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "fishing", message.body as? String == "exit" { stopFishing() }
    }

    func apply() {
        let battery = defaults.bool(forKey: "batteryPause") && onBattery
        for w in windows {
            let stop = w !== fishing && (paused || battery || isCovered(w) || !w.occlusionState.contains(.visible))
            let js = "window.setTank && setTank(\"\(waters.first { $0.0 == defaults.string(forKey: "water") }?.0 ?? "reef")\", \(defaults.bool(forKey: "clock")), \(defaults.integer(forKey: "count")), \(stop), \(defaults.integer(forKey: "fps")))"
            (w.contentView as? WKWebView)?.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    func rebuildMenu() {
        let m = NSMenu()
        func add(_ title: String, _ action: Selector, on: Bool, value: Any? = nil) {
            let i = NSMenuItem(title: title, action: action, keyEquivalent: "")
            i.target = self; i.state = on ? .on : .off; i.representedObject = value
            m.addItem(i)
        }
        if fishing != nil || !["route", "lavender", "village", "magma", "newyear"].contains(defaults.string(forKey: "water")) {
            add(fishing == nil ? "Go fishing" : "Stop fishing", #selector(toggleFishing), on: false)
            m.addItem(.separator())
        }
        let water = defaults.string(forKey: "water"), count = defaults.integer(forKey: "count")
        for (id, name) in waters { add(name, #selector(setWater), on: water == id, value: id) }
        m.addItem(.separator())
        for (name, n) in [("A few Pokémon", 16), ("Some Pokémon", 30), ("Lots of Pokémon", 50)] {
            add(name, #selector(setCount), on: count == n, value: n)
        }
        m.addItem(.separator())
        for n in [30, 60, 120] { add("\(n) FPS", #selector(setFPS), on: defaults.integer(forKey: "fps") == n, value: n) }
        m.addItem(.separator())
        add("Show clock", #selector(toggleClock), on: defaults.bool(forKey: "clock"))
        add("React to my Mac", #selector(toggleReact), on: defaults.bool(forKey: "react"))
        add("Click to feed", #selector(toggleFeed), on: defaults.bool(forKey: "feed"))
        add("Pause on battery", #selector(toggleBattery), on: defaults.bool(forKey: "batteryPause"))
        add("Pause when a window is open", #selector(toggleWindowPause), on: defaults.bool(forKey: "windowPause"))
        add("Pause", #selector(togglePause), on: paused)
        add("Open at login", #selector(toggleLogin), on: SMAppService.mainApp.status == .enabled)
        m.addItem(.separator())
        m.addItem(NSMenuItem(title: "Quit PKMN Wallpaper", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        item.menu = m
    }

    func changed() { rebuildMenu(); apply() }
    @objc func setWater(_ s: NSMenuItem) { defaults.set(s.representedObject, forKey: "water"); changed() }
    @objc func setCount(_ s: NSMenuItem) { defaults.set(s.representedObject, forKey: "count"); changed() }
    @objc func setFPS(_ s: NSMenuItem) { defaults.set(s.representedObject, forKey: "fps"); changed() }
    @objc func toggleClock() { defaults.set(!defaults.bool(forKey: "clock"), forKey: "clock"); changed() }
    @objc func toggleBattery() { defaults.set(!defaults.bool(forKey: "batteryPause"), forKey: "batteryPause"); changed() }
    @objc func toggleWindowPause() { defaults.set(!defaults.bool(forKey: "windowPause"), forKey: "windowPause"); covered = coveredDisplays; changed() }
    @objc func toggleReact() { defaults.set(!defaults.bool(forKey: "react"), forKey: "react"); changed() }
    @objc func toggleFeed() { defaults.set(!defaults.bool(forKey: "feed"), forKey: "feed"); changed() }
    @objc func togglePause() { paused.toggle(); changed() }
    @objc func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() } else { try SMAppService.mainApp.register() }
        } catch { NSAlert(error: error).runModal() }
        rebuildMenu()
    }
}

let app = NSApplication.shared
let delegate = App()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()

import SwiftUI
import Capacitor

struct CapacitorView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GeometryProbeViewController()
    }

    func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

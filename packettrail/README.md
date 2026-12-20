# PacketTrail — Network Packet Lab

An interactive, browser-based lab that shows how data travels across a network and how it gets attacked:
trace a message layer by layer, block it with a firewall, build your own network and capture packets.
Built for **CS181** with plain HTML, CSS and JavaScript. No frameworks, no build step, no server needed.

![Welcome page](assets/screenshots/welcome.png)

## Features
- Layer-by-layer packet journey (App, TCP, IP, Ethernet) in 10 steps with a hop-by-hop TTL table
- Five topologies: star, bus, ring, mesh and tree
- Seven attacks explained with layer, evidence and defence (eavesdropping, IP spoofing, SYN flood and more)
- TCP three-way handshake walkthrough
- Firewall lab: block or allow by destination port or source IP
- Packet Tracer style lab: add and drag PCs, switches, routers and servers, cable them, set IPs, ping in Realtime or Simulation mode, and use a command line
- Virtual traffic monitoring: live bandwidth, protocol mix and suspicious sources
- Virtual packet analyzer: a safe, simulated Wireshark with header inspection
- Lessons, a 10-question quiz, a threat report and 5 guided missions with points and ranks (Rookie to Cyber Guardian)
- Five colour themes, dark and light mode, sound and cursor effects, reduced-motion support

| Simulator | Packet Tracer lab |
|---|---|
| ![Simulator](assets/screenshots/simulator.png) | ![Packet Tracer lab](assets/screenshots/packet-tracer-lab.png) |

## Run locally
```bash
git clone https://github.com/<your-username>/packettrail.git
cd packettrail
python3 -m http.server 8000
```
Then open http://localhost:8000

You can also just double-click `index.html`; the app uses no `fetch()` or modules, so it works from `file://` too.
On the welcome page choose **Continue as a guest** (or **Launch live demo**).

## Project structure
```
index.html          page markup
css/                stylesheets (loaded in order from index.html)
js/                 scripts (loaded in order from index.html)
assets/images/      icon
assets/screenshots/ images used in this README
```
| File | Purpose |
|---|---|
| `css/base.css` | core layout, components and diagram styles |
| `css/theme.css` | dark site shell, welcome page and dashboard styling |
| `css/readability.css` | font sizes, spacing and small-screen fixes |
| `css/palettes.css` | the five colour palettes |
| `js/packet-bytes.js` | welcome-page "turn your words into a packet" byte viewer |
| `js/app.js` | main app: simulator, attacks, firewall, lab, monitor, analyzer, quiz, accounts |
| `js/effects.js` | sound, effects, missions, alert banner and landing page |
| `js/lab-enhancements.js` | continue-mission button, full-screen map, lab drag and cable, cursor |
| `js/palette.js` | colour theme selector |

Keep the `<link>` / `<script>` order in `index.html`; later files build on earlier ones.

## Demo script (about 5 minutes)
1. Open the app and click **Continue as a guest**.
2. **Dashboard**: show the missions and the progress ring.
3. **Simulator**: send "Hello server" over HTTP on Star and press *Next* through all 10 steps.
4. Switch to **HTTPS**, add an **Eavesdropping** attacker and send again.
5. Add a firewall rule (Block, Destination port, 80), send HTTP and watch it stop at the router.
6. **Packet Tracer lab**: click *Example*, ping `10.0.0.10` from `192.168.1.10`, then select the router and type `show ip route`.
7. **Traffic monitoring** and **Packet analyzer**: show live counters and inspect a packet's headers.
8. Finish with the **Quiz** and **Threat report**.

## Deploy on GitHub Pages
Repository **Settings → Pages → Deploy from a branch → `main` / root**.
Your site will be live at `https://<your-username>.github.io/packettrail/`.

## Notes
- Accounts and scores are stored in your browser's `localStorage` only. Nothing is sent to a server.
- Limitations: fixed example addresses, three fixed PCs in the simulator, attacks are explained rather than fully simulated, the HTTPS "encryption" is illustrative only (not real TLS), and the firewall matches only destination port and source IP.

## License
MIT — see [LICENSE](LICENSE).

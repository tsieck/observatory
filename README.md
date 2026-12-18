# Observatory

A telescope view of an imaginary sky, rendered in ASCII behind your Mac desktop icons. Watch a ringed planet and its moons drift past a distant nebula, and look for the occasional meteor.

![A purple ringed planet and its moons hang above a mountaintop observatory beneath a glowing galaxy.](docs/observatory.png)

**[Download Observatory for Mac](https://github.com/tsieck/observatory/releases/latest/download/Observatory-macOS.zip)** · [20-second preview with sound](https://github.com/tsieck/observatory/releases/download/v1.0.0/Observatory-Preview.mp4) · [Release notes](https://github.com/tsieck/observatory/releases/latest)

## Get started

The download runs on **Apple silicon Macs with macOS 13 or later**. It’s signed with Developer ID and notarized by Apple. The notarization ticket is included for offline verification.

Unzip the download and move **Observatory.app** to Applications. macOS may ask you to [confirm the first launch](https://support.apple.com/en-us/102445).

Open Observatory and click the **ringed planet icon** in the menu bar. If the icon is hidden, open the app again from Finder to bring up the controls. Sound starts on first launch.

## Explore the sky

- Adjust **Sky drift** from 0.60× to 1.40× to change how fast the sky moves.
- Use **Magnification** for a closer look at the planet or a wider view of the surrounding stars.
- Balance **Chimes** and **Atmosphere** independently. For a quieter background, lower Chimes and leave the sustained tones of Atmosphere playing.

## Wallpaper and sound

- Adjust **Brightness** to make desktop icons easier to read. The wallpaper lets clicks pass through to Finder.
- Pause the picture with the button on the preview, or turn off **Live wallpaper** to keep only the sound. **Sound** mutes or restores the mix without changing the picture.
- In **Settings**, choose Coarse, Balanced or Fine ASCII detail. Turn off **All displays** to use just the main screen. **Open at login** is optional and starts off.
- The scene normally runs at 30 fps. **Save energy at 15 fps** or macOS Low Power Mode reduces the frame rate. Rendering pauses when the scene is fully covered and the controls are closed.

Observatory saves your settings locally. Right-click the menu bar icon for quick controls. **Quit Observatory** stops playback and removes the scene. Your system wallpaper stays unchanged.

## Build on a Mac

Use Xcode or its Command Line Tools for the Swift compiler and macOS SDK. After cloning, the included artwork and sound files let you build offline.

```sh
git clone https://github.com/tsieck/observatory.git
cd observatory
./build.sh build
open "build/Observatory.app"
```

The script builds for the current Mac architecture, applies an ad hoc signature for local use, and creates `build/Observatory-macOS.zip` alongside the app. Use a fresh output folder for another build, such as `./build.sh build/next`.

Public releases go through a separate [signing and notarization process](docs/releasing.md).

## Edit the scene and sound

`Scene/art.js` draws the procedural sky and animates the telescope view. The WebGL shader in `Scene/glyphs.glsl` converts the scene to ASCII. `Audio.swift` plays one stereo mix across all displays.

Regenerate only the assets you changed, then rebuild the app. The first two commands need Node.js. No additional packages are required.

- `node Scene/build.mjs` rebuilds `Resources/Scene.html`. Open it in a browser to preview the picture.
- `node Sound/render.mjs` regenerates the stereo files in `Resources/audio/`.
- `swift Icon.swift` redraws the app icon and menu bar symbol.

## Native checks

Quit Observatory and run these commands in a logged-in Mac desktop session from the source folder.

```sh
./build.sh checks check
mkdir -p captures
cd captures
"../checks/Observatory.app/Contents/MacOS/Observatory" --verify-wallpaper
```

The diagnostic app uses separate settings, opens the controls and plays quiet audio. It checks the desktop view, preview, animation, magnification, brightness, pause and audio controls. It writes snapshots of its own scene and controls into `captures/`, prints its results and exits automatically.

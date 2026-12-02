# Haunted Shores — London, 1901

A browser-based Three.js open-world game set in a fictional Victorian London.

## Run locally

Serve this folder over HTTP, then open `http://localhost:8000`:

```powershell
python -m http.server 8000
```

The game loads Three.js and cannon.js from public CDNs, so an internet
connection is required. No package installation or build step is needed.

## Licensing and credits

The original game source is licensed under the MIT License in [LICENSE](LICENSE).
Third-party assets retain their own licenses and are not relicensed by the
project's MIT license. See the asset-specific credits:

- [Character models](assets/models/characters/ASSET_CREDITS.txt) — Quaternius,
  CC0 1.0.
- [Environment models and textures](assets/models/environment/ASSET_CREDITS.txt)
  — Quaternius and Poly Haven, CC0 1.0.
- [Vehicle models](assets/models/vehicles/ASSET_CREDITS.txt) — includes the
  required ToyCar CC BY 4.0 attribution and model-specific notes.
- [Bundled asset manifest](assets/models/bundled/ASSET_MANIFEST.json).

The Ferrari model's redistribution permission was confirmed by the project
owner; its original model-specific license is not identified in the project
metadata. See the vehicle credits before reusing that model separately.

Runtime libraries are loaded from CDNs rather than redistributed here:
[Three.js](https://github.com/mrdoob/three.js) (MIT) and
[cannon.js](https://github.com/schteppe/cannon.js) (MIT).

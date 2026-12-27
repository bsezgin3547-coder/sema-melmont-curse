# Petyr Daelish model üretimi

Kaynak model `source/witch_king_of_angmar.usdz` dosyasıdır (lisans: `source/LICENSE.txt`); oyun paketine girmez. Aşağıdaki komutlar depo kökünden çalışır. Python 3, numpy, scipy ve Pillow gerekir.

```
SRC=$(mktemp -d); unzip -q tools/daelish/source/witch_king_of_angmar.usdz -d "$SRC"
export DAELISH_SRC="$SRC" PYTHONDONTWRITEBYTECODE=1
python3 tools/daelish/build.py assets/models/petyr_daelish.glb "$SRC/events.json"
python3 tools/daelish/pack.py "$SRC/events.json" game/packs/rig3d.petyr_daelish.json
```

`usdc.py` USD okuyucu, `rig.py` iskelet/ağırlık/anchor, `solve.py` IK ve kumaş-zincir simülasyonu, `clips.py` animasyon pozları ve event zamanları.

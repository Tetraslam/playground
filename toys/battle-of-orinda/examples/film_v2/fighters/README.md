# Orinda fighter lookdev

Run from `toys/battle-of-orinda/scripts/film_v2`. Each build resets its dedicated scene and saves the standalone collection before adding studio lights. The four-angle sheets use Cycles GPU, 64 samples and AgX.

```sh
set -e
trap 'ba --session astra_fighters session.shutdown' EXIT
for ship in xwing tie; do
  ba --session astra_fighters script assets/build_fighters.js --module_paths "$PWD" --params "{\"ship\":\"$ship\"}"
done
```

Append `Hero_XWing` or `Hero_TIEInterceptor` from `renders/film_v2/assets/`. Move the corresponding `_Root` empty. The X-wing opens at 18°; set the Y rotation of all four `SFoil_*` meshes to zero to close. Restore −18° for RT/LB and +18° for LT/RB.

![T-65 with open S-foils](asset_xwing_lookdev.png)
![181st interceptor](asset_tie_interceptor_lookdev.png)

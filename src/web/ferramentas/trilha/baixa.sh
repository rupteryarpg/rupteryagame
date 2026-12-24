#!/bin/sh
# Baixa só as pastas usadas das duas bibliotecas em domínio público (CC0) da Versilian Studios. Rode na pasta de trabalho, fora do Git.
for r in VSCO-2-CE VCSL; do [ -d $r ] || git clone --depth 1 --filter=blob:none --no-checkout https://github.com/sgossner/$r; done
git -C VSCO-2-CE sparse-checkout set --no-cone --stdin <<'L' && git -C VSCO-2-CE checkout
/LICENSE
/Strings/Cello Section/susvib/
/Strings/Cello Section/trem/
/Strings/Cello Section/spic/
/Strings/Viola Section/susvib/
/Strings/Viola Section/trem/
/Strings/Viola Section/spic/
/Strings/Violin Section/susVib/
/Strings/Violin Section/Trem/
/Strings/Violin Section/Spic/
/Strings/Solo Violin/Arco Vib/
/Strings/Solo Contrabass/SusVib/
/Strings/Solo Contrabass/Pizz/
/Strings/Solo Contrabass/Spic/
/Strings/Harp/
/Brass/F Horn/sus/
/Brass/Tenor Trombone/sus/
/Woodwinds/Oboe/Vib/
/Woodwinds/Flute/susvib/
/Woodwinds/Clarinet/susLong/
/Woodwinds/Bassoon/vib/
/Percussion/Timpani/
/VSCO 1 Percussion/drums/bass/
/VSCO 1 Percussion/drums/other/ethnic/giant/
/VSCO 1 Percussion/varMetal/Gong/
/VSCO 1 Percussion/varMetal/Cymbals/susp/
/Brass/Tuba/sus/
/Brass/Tuba/stac/
/Brass/Trumpet/sus/
/Brass/Trumpet/stac/
/Brass/F Horn/stac/
/Brass/Tenor Trombone/stac/
/Strings/Violin Section/Pizz/
/Strings/Viola Section/pizz/
/Strings/Cello Section/pizzT/
/Strings/Solo Contrabass/Trem/
/VSCO 1 Percussion/drums/tenor/tenor_lower/
L
git -C VCSL sparse-checkout set --no-cone --stdin <<'L' && git -C VCSL checkout
/LICENSE
/Chordophones/Composite Chordophones/Strumstick/
/Chordophones/Composite Chordophones/Folk Harp/
/Chordophones/Zithers/Harpsichord, French/Sustains/
/Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow/
/Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib/
/Aerophones/Edge-blown Aerophones/Baroque Alto Recorder/SusVib/
/Aerophones/Edge-blown Aerophones/Pipe Organ/
/Idiophones/Friction Idiophones/Wine Glasses/Sustains/
/Idiophones/Struck Idiophones/Hand Chimes/
/Aerophones/Edge-blown Aerophones/Baroque Bass Recorder/SusVib/
/Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/
/Aerophones/Edge-blown Aerophones/Pipe Organ/Loud Pedal/
/Aerophones/Lip Aerophones/Didgeridoo/
/Chordophones/Zithers/Dan Tranh/Normal/
/Chordophones/Zithers/Dan Tranh/Tremolo/
/Idiophones/Struck Idiophones/Anvil/
/Idiophones/Struck Idiophones/Balafon/Soft Mallet/
/Idiophones/Struck Idiophones/Marimba/
/Idiophones/Struck Idiophones/Tubular Bells 1/
/Idiophones/Struck Idiophones/Tubular Bells 2/
/Idiophones/Struck Idiophones/Glockenspiel/
/Idiophones/Struck Idiophones/Mark Trees/
/Idiophones/Struck Idiophones/Tambourine 1/
/Chordophones/Zithers/Grand Piano, Steinway B/Sus/
/Membranophones/Struck Membranophones/Darbuka/
/Membranophones/Struck Membranophones/Frame Drum/
/Membranophones/Struck Membranophones/Snare Drum, Rope Tension/
/Membranophones/Struck Membranophones/Bass Drum 1/
L

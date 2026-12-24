#!/bin/bash
# compila_motor.sh <engine-sim> <simple-2d-constraint-solver> <pasta de obra nova> : gera <pasta>/motor, sem interface gráfica
# fontes (licença MIT, Ange Yaghi): github.com/ange-yaghi/engine-sim em 85f7c3b e github.com/ange-yaghi/simple-2d-constraint-solver em 3083ff9
set -e; ES=$(realpath "$1"); SC=$(realpath "$2"); mkdir -p "$3"; O=$(realpath "$3"); A=$(cd "$(dirname "$0")" && pwd)
[ -e "$O/base" ] && { echo "a pasta $O já tem uma compilação; use uma pasta nova"; exit 1; }
mkdir -p "$O/base/dependencies/submodules" "$O/obj"; cp -r "$ES/src" "$ES/include" "$O/base/"; cp -r "$SC" "$O/base/dependencies/submodules/simple-2d-constraint-solver"
# ajustes para compilar fora do Windows e sem a interface gráfica
sed -i 's#"\.\.\\include\\#"../include/#' "$O"/base/src/*.cpp; sed -i '/assert(m_antialiasingFilters == nullptr);/d' "$O/base/src/piston_engine_simulator.cpp"; sed -i 's/\([^:]\)fpclassify(/\1std::fpclassify(/' "$O/base/src/synthesizer.cpp"
sed -i 's/extern constexpr/inline constexpr/' "$O/base/include/constants.h" "$O/base/include/units.h"
sed -i 's/double p_fuel = 0.0;/double p_fuel;/; s/double p_inert = 1.0;/double p_inert;/; s/double p_o2 = 0.0;/double p_o2;\n            Mix() : p_fuel(0.0), p_inert(1.0), p_o2(0.0) {}/' "$O/base/include/gas_system.h"
printf '#pragma once\n#include <cstring>\n#include <cmath>\n#include <algorithm>\n' > "$O/base/include/delta.h"      # substitui a biblioteca gráfica, que não é usada
printf '#pragma once\n#include <cstring>\n#include <cstdint>\n#include <cassert>\n#include <cfloat>\n#include <cmath>\n#include <algorithm>\n#include <string>\n#define __forceinline inline __attribute__((always_inline))\n' > "$O/compat.h"
FL="-std=c++17 -O3 -march=native -fpermissive -w -pthread -include $O/compat.h -I$O/base/include"
FONTES="audio_buffer camshaft combustion_chamber connecting_rod convolution_filter crankshaft cylinder_bank cylinder_head delay_filter derivative_filter direct_throttle_linkage dynamometer engine exhaust_system feedback_comb_filter filter fuel function gas_system gaussian_filter governor ignition_module impulse_response intake jitter_filter leveling_filter low_pass_filter part piston piston_engine_simulator simulator standard_valvetrain starter_motor synthesizer throttle transmission utilities valvetrain vehicle vehicle_drag_constraint vtec_valvetrain"
{ for f in $FONTES; do echo "g++ $FL -c $O/base/src/$f.cpp -o $O/obj/es_$f.o"; done; for f in "$O"/base/dependencies/submodules/simple-2d-constraint-solver/src/*.cpp; do echo "g++ $FL -c $f -o $O/obj/scs_$(basename "$f" .cpp).o"; done; echo "g++ $FL -c $A/motor.cpp -o $O/obj/motor.o"; } | xargs -P "${JOBS:-$(nproc)}" -I{} sh -c '{}'
g++ -pthread "$O"/obj/*.o -o "$O/motor"; echo "pronto: $O/motor <roteiro.txt> <saida.f32> <cruzado|plano> [frequencia]"

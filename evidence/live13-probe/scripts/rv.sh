#!/bin/zsh
# rv.sh NAME BASE 'js-arg-expression'  : call request_view_state_change(<arg>) from Lv13ProbeP, shot NAME, diff with BASE
cd ${0:a:h}; export PORT=7483
name=$1 base=$2 arg=$3
python3 send13.py "call(\"live_app control_surfaces 6\",\"request_view_state_change\", $arg)" 1.2 | grep -E '^[0-9.]+ (=|!)' | cut -c1-200
python3 send13.py 'JSON.stringify((()=>{const v=JSON.parse(get("live_app control_surfaces 6","view_state")[0]||"{}"); return [v.EncodersShowLabel,v.EncodersValueStyle,v.EncodersVisualStyle,v.BankIndex];})())' 0.8 | grep -E '^[0-9.]+ =' | cut -c1-400
python3 probe13.py shot $name | sed 's/^/  /'
python3 coldiff.py frames/$base.bin frames/$name.bin

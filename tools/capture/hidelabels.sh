#!/bin/zsh
# hidelabels.sh: hide Push 3 encoder labels, values and dials for the selected device (Live 13 request_view_state_change).
cd ${0:a:h}; python3 send13.py 'call("live_app control_surfaces 6","request_view_state_change", JSON.stringify({EncodersShowLabel:[false,false,false,false,false,false,false,false],EncodersValueStyle:["None","None","None","None","None","None","None","None"],EncodersVisualStyle:["None","None","None","None","None","None","None","None"]}))' 0.5 >/dev/null

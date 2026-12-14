#!/bin/bash
# Read-only local sampler. No sudo, dependencies, or network probes.
export LC_ALL=C
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
emit() { printf '%s\t%s\n' "$1" "$2"; }
# top's second sample gives interval CPU usage, not the since-boot first sample.
cpu=$(/usr/bin/top -l 2 -s 1 -n 0 2>/dev/null | /usr/bin/awk '/CPU usage:/ {for(i=1;i<=NF;i++) if($i ~ /^idle/) {v=$(i-1);gsub(/%/,"",v);if(v ~ /^[0-9.]+$/) x=100-v}} END{if(x!="") printf "%.2f",x}')
emit cpu "$cpu"
# Physical memory estimate: non-purgeable anonymous + wired + compressed.
# Fall back to active + wired + compressed when anonymous pages are absent.
total=$(/usr/sbin/sysctl -n hw.memsize 2>/dev/null)
vm=$(/usr/bin/vm_stat 2>/dev/null | /usr/bin/awk '
 /page size of/ {for(i=1;i<=NF;i++)if($i=="of")size=$(i+1)}
 /^Pages active:/ {active=$NF+0;ha=1}
 /^Anonymous pages:/ {anon=$NF+0;hn=1}
 /^Pages purgeable:/ {purge=$NF+0}
 /^Pages wired down:/ {wired=$NF+0;hw=1}
 /^Pages occupied by compressor:/ {comp=$NF+0;hc=1}
 END{if(size>0&&hw&&hc&&(hn||ha)){app=(hn?anon-purge:active);if(app<0)app=0;printf "%.0f",(app+wired+comp)*size}}')
emit memTotal "$total"; emit memUsed "$vm"
# GPU statistics are best effort; unsupported drivers return blank.
gpu=$(/usr/sbin/ioreg -r -d 1 -c IOAccelerator 2>/dev/null | /usr/bin/sed -nE 's/.*"Device Utilization %"[[:space:]]*=[[:space:]]*([0-9]+).*/\1/p' | /usr/bin/awk '$1>=0&&$1<=100{if(!n++||$1>m)m=$1}END{if(n)print m}')
emit gpu "$gpu"
battery=$(/usr/bin/pmset -g batt 2>/dev/null)
emit battery "$(printf '%s\n' "$battery" | /usr/bin/awk 'match($0,/[0-9]+%/){print substr($0,RSTART,RLENGTH-1);exit}')"
case "$battery" in *"not charging"*) power=ac;; *"discharging"*) power=battery;; *"charging"*) power=charging;; *"AC Power"*) power=ac;; *"Battery Power"*) power=battery;; *) power=unknown;; esac
emit power "$power"
volume=/System/Volumes/Data; [ -d "$volume" ] || volume=/
/bin/df -k "$volume" 2>/dev/null | /usr/bin/awk 'NR>1&&$3~/^[0-9]+$/&&$4~/^[0-9]+$/{printf "diskUsed\t%.0f\n",$3*1024;printf "diskFree\t%.0f\n",$4*1024;exit}'
emit model "$(/usr/sbin/sysctl -n machdep.cpu.brand_string 2>/dev/null | /usr/bin/tr '\t\r\n' '   ' | /usr/bin/sed 's/[[:space:]]*$//')"
# IPv4 default route, falling back to IPv6. A route is not proof of internet access.
routeif=$(/sbin/route -n get default 2>/dev/null | /usr/bin/awk '$1=="interface:"{print $2;exit}')
[ -n "$routeif" ] || routeif=$(/sbin/route -n get -inet6 default 2>/dev/null | /usr/bin/awk '$1=="interface:"{print $2;exit}')
case "$routeif" in *[!a-zA-Z0-9]* ) routeif=;; esac
emit route "$routeif"
# Map actual hardware names, rather than assuming en0 is Wi-Fi.
ports=$(/usr/sbin/networksetup -listallhardwareports 2>/dev/null | /usr/bin/awk '/^Hardware Port: /{p=substr($0,16)} /^Device: /{d=$2;if(d~/^[a-zA-Z0-9]+$/){t=tolower(p);if(t~/wi-fi|airport|wireless/)k="wifi";else if(t~/ethernet|lan|10\/100|gbe/)k="lan";else k="other";print k "\t" d}}')
if [ -n "$ports" ]; then
 while IFS=$'\t' read -r kind dev; do
  [ -n "$dev" ] || continue
  case "$kind" in wifi|lan) ;; *) continue;; esac
  details=$(/sbin/ifconfig "$dev" 2>/dev/null)
  if [ -z "$details" ]; then status=unknown
  elif printf '%s\n' "$details" | /usr/bin/grep -q 'status: active'; then status=active
  elif printf '%s\n' "$details" | /usr/bin/grep -q 'status: inactive'; then status=inactive
  elif printf '%s\n' "$details" | /usr/bin/grep -q 'flags=.*<[^>]*RUNNING'; then status=active
  else status=unknown; fi
  printf 'iface\t%s\t%s\t%s\n' "$kind" "$dev" "$status"
 done <<< "$ports"
fi
# Only the link-level row; avoid double counting the IPv4/IPv6 rows.
if [ -n "$routeif" ]; then
 /usr/sbin/netstat -ibn 2>/dev/null | /usr/bin/awk -v dev="$routeif" '
 NR==1{for(i=1;i<=NF;i++){if($i=="Ibytes")rx=i;if($i=="Obytes")tx=i};cols=NF;next}
 ($1==dev||$1==dev"*")&&$3~/^<Link#/&&rx&&tx{offset=NF-cols;if(offset==0||offset==-1){a=$(rx+offset);b=$(tx+offset);if(a~/^[0-9]+$/&&b~/^[0-9]+$/){print "rx\t" a;print "tx\t" b;exit}}}'
fi
emit at "$(/bin/date +%s)"

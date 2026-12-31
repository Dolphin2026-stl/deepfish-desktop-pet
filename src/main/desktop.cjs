const fs = require("node:fs");
const { execFile } = require("node:child_process");

// Use Windows accessibility bounds. Never interpolate a filename into shell code.
const locate = String.raw`

Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$root=[Windows.Automation.AutomationElement]::RootElement
$child=[Windows.Automation.TreeScope]::Children
$desc=[Windows.Automation.TreeScope]::Descendants
$ae=[Windows.Automation.AutomationElement]
function Match-Property($property,$value) {
  New-Object Windows.Automation.PropertyCondition($property,$value)
}
foreach($window in $root.FindAll($child,[Windows.Automation.Condition]::TrueCondition)){
  if($window.Current.ClassName -notin 'Progman','WorkerW'){continue}
  $list=$window.FindFirst($desc,(Match-Property $ae::ClassNameProperty 'SysListView32'))
  if(!$list){continue}

Add-Type -AssemblyName Accessibility
Add-Type -ReferencedAssemblies Accessibility -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using Accessibility;
public static class DesktopList {
 [DllImport("oleacc.dll")] static extern int AccessibleObjectFromWindow(IntPtr h, uint id, ref Guid iid,[MarshalAs(UnmanagedType.Interface)]out IAccessible acc);
 public static string Find(IntPtr h,string name){
  IAccessible obj;
  var guid=typeof(IAccessible).GUID;
  if(AccessibleObjectFromWindow(h,0xfffffffc,ref guid,out obj)!=0)return "";
  for(int i=1;i<=obj.accChildCount;i++){
   string label=obj.get_accName(i);
   if(label!=name && label!=System.IO.Path.GetFileNameWithoutExtension(name))continue;
   int x,y,w,height;
   obj.accLocation(out x,out y,out w,out height,i);
   if(w>0 && height>0)return string.Format("{{\"x\":{0},\"y\":{1}}}",x+w/2,y+height/2);
  }
  return "";
 }
}
'@
[DesktopList]::Find([IntPtr]$list.Current.NativeWindowHandle,$env:FISH_ITEM)
}
`;
function powershell(command, env, done) {
  execFile("powershell.exe", ["-NoProfile","-NonInteractive","-Command",command],
    {windowsHide:true,timeout:8000,env:{...process.env,...env}},(err,stdout)=>{
      if(!err && stdout.trim()) {
        try { return done(JSON.parse(stdout)); } catch {}
      }
      done(null);
    });
}

function watchDesktop(dir, notify) {
  let known = new Set(fs.readdirSync(dir)), timer, closed=false;
  const watcher=fs.watch(dir,(event)=>{
    if(event!=="rename") return;
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(closed) return;
      let entries;
      try { entries=fs.readdirSync(dir); } catch { return; }
      const added=entries.filter(x=>!known.has(x) && !/^(~|\.)|\.(tmp|crdownload|part|ini)$/i.test(x));
      known=new Set(entries);
      if(!added.length) return;
      const name=added.at(-1);
      const kind=/饭|吃|蛋糕|奶茶|鱼|美食|rice|food/i.test(name)?"snack":
        /\.(zip|rar|7z|exe|dat)$/i.test(name)?"puzzle":"peek";
      powershell(locate,{FISH_ITEM:name},point=>{
        if(!closed && known.has(name)) notify(kind,point);
      });
    },750);
  });
  const close=()=>{closed=true;clearTimeout(timer);watcher.close();};
  watcher.on("error",close);
  return close;
}

function nudge() {
  powershell(`
Add-Type -AssemblyName System.Windows.Forms
$c=[Windows.Forms.Cursor]
if([Windows.Forms.Control]::MouseButtons -ne 'None'){exit}
$p=$c::Position
Start-Sleep -Milliseconds 150
if($c::Position -eq $p -and [Windows.Forms.Control]::MouseButtons -eq 'None'){
  $c::Position=[Drawing.Point]::new(($p.X+12),$p.Y)
}`,{},()=>{});
}
module.exports={watchDesktop,nudge,locate};

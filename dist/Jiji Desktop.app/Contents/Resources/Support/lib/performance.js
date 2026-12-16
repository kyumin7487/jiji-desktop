export const economy=()=>{try{return document.documentElement.getAttribute('data-jiji-economy')==='1';}catch(e){return false;}};
export const setEconomy=value=>{document.documentElement.setAttribute('data-jiji-economy',value?'1':'0');};
export const helper='/usr/bin/python3 "$HOME/Library/Application Support/Jiji Desktop/widgets/Jiji.widget/lib/maintenance.py"';
export const quoteArg=s=>"'"+String(s).replace(/'/g,"'\"'\"'")+"'";

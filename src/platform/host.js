const windows=document.documentElement.dataset.host==='windows';
const macHost=document.documentElement.dataset.host==='mac';
const android=document.documentElement.dataset.host==='android';
if(!macHost&&!windows&&!android)throw Error('Unsupported app host');

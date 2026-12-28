const windows=document.documentElement.dataset.host==='windows';
const macHost=document.documentElement.dataset.host==='mac';
const android=document.documentElement.dataset.host==='android';
const ios=document.documentElement.dataset.host==='ios';
const handheld=android||ios;
if(!macHost&&!windows&&!handheld)throw Error('Unsupported app host');

const windows=document.documentElement.dataset.host==='windows';
const macHost=document.documentElement.dataset.host==='mac';
const android=document.documentElement.dataset.host==='android';
const native=macHost||windows||android;

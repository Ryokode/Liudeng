// Start after every page and host adapter has registered.
collection.subscribe(refreshLibrary);
initAuto();
applyAppearance();
refreshClock();
renderHomeFaces();
updateRail();
promptMode('share');
arrangeHome();

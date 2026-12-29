// Start after every page and host adapter has registered.
collection.subscribe(refreshLibrary);
applyAppearance();
refreshClock();
renderHomeFaces();
updateRail();
promptMode('share');
arrangeHome();

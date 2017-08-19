js := \
	content_scripts/*.js \
	background/*.js
locale_files := $(shell find _locales -type f)
common_files := \
	$(locale_files) \
	manifest.json \
	background/* \
	content_scripts/* \
	data/*
firefox_files := \
	$(common_files)
chromium_files := \
	$(common_files)

.PHONY: run firefox chromium clean change_to_firefox change_to_chromium lint doc

run:
	web-ext -f /home/jukka/Downloads/firefox_dev/firefox \
		-u https://en.wikipedia.org/wiki/Main_Page \
		-p dev-edition-default \
		run

firefox: change_to_firefox
	zip -r fix_image.xpi $(firefox_files)

chromium: change_to_chromium
	zip fix_image.zip $(chromium_files)

change_to_firefox:
	cp firefox/manifest.json .

change_to_chromium:
	cp chromium/manifest.json .

lint:
	eslint --env es6 $(js)

doc:
	jsdoc -c conf.json -d doc $(js)

clean:
	rm manifest.json

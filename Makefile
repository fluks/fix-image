js := \
	content_scripts/*.js \
	background/*.js \
	browser_action/*.js
locale_files := $(shell find _locales -type f)
common_files := \
	$(locale_files) \
	manifest.json \
	background/* \
	content_scripts/* \
	browser_action/* \
	data/* \
	LICENSE
firefox_files := \
	$(common_files)
chromium_files := \
	$(common_files)

firefox-bin := ~/programs/firefox_dev/firefox
ff-profile := dev-edition-default

android-device=$(shell adb devices | head -2 | tail -1 | cut -f 1)

version_suffix := $(shell grep -o '[0-9]\.[0-9]\.[0-9]' manifest.json | head -1 | sed 's/\./_/g')

.PHONY:
	run \
	run-firefox-android \
	firefox \
	chromium \
	clean \
	change_to_firefox \
	change_to_chromium \
	lint \
	doc \
	supported_versions \
	compare_install_and_source \
	show-doc

run:
	 web-ext \
		-f $(firefox-bin) \
		-u https://en.wikipedia.org/wiki/Main_Page \
		-u about:debugging \
		-u about:addons \
		-p $(ff-profile) \
		run

run-firefox-android:
	web-ext run \
	   --target=firefox-android \
	   --android-device=$(android-device) \
	   --firefox-apk=org.mozilla.fenix \
	   --firefox-apk-component=HomeActivity

firefox: change_to_firefox
	zip fix-image-$(version_suffix).xpi $(firefox_files)

chromium: change_to_chromium
	zip fix-image-$(version_suffix).zip $(chromium_files)

change_to_firefox:
	cp firefox/manifest.json .

change_to_chromium:
	cp chromium/manifest.json .

lint:
	# Check JSON syntax.
	$(foreach file,$(locale_files),python3 -m json.tool < $(file) 1>/dev/null || exit;)
	eslint $(js)
	web-ext lint --ignore-files=doc

doc:
	jsdoc -c conf.json -d doc $(js)

clean:
	rm manifest.json

supported_versions:
	# Set verbosity on command line: verbosity='-v{1,2}'
	min_ext_ver.pl -b firefox,chrome,andr $(verbosity) $(js)

# usage: make compare_install_and_source install=PATH1 source=PATH2
# where PATH1 is path to the installed addon in
# ~/.mozilla/firefox/PROFILE/extensions/fiximage@fluks.xpi and PATH2 is
# path to the generated xpi you can create with make firefox.
tmp_install := /tmp/_install
tmp_source := /tmp/_source
compare_install_and_source:
	@mkdir $(tmp_install)
	@unzip -qqd $(tmp_install) $(install)
	@rm -rf $(tmp_install)/META-INF
	@mkdir $(tmp_source)
	@unzip -qqd $(tmp_source) $(source)
	diff -r $(tmp_install) $(tmp_source)
	@rm -rf $(tmp_install) $(tmp_source)

show-doc:
	$(shell firefox file://$(shell readlink -f doc/index.html))

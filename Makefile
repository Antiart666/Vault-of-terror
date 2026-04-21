# Action Description: Lagg till enkla kommandon for att kora Pillow-baserad asset-omskalning i assets/backgrounds.

.PHONY: resize-assets resize-assets-dry-run resize-backgrounds resize-backgrounds-dry-run

resize-assets:
	python3 tools/resize_assets.py

resize-assets-dry-run:
	python3 tools/resize_assets.py --dry-run

resize-backgrounds: resize-assets

resize-backgrounds-dry-run: resize-assets-dry-run
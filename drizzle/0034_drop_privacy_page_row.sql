-- contract: /privacy is now the network's standard page, written in code from Prelum's privacyPolicy; nothing reads the page:privacy row.
DELETE FROM content_blocks WHERE key = 'page:privacy';

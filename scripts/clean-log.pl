# Cleans a terminal recording for sharing. Usage: perl scripts/clean-log.pl <file>
# Drops colour/escape codes and carriage returns, the "Script started/done" lines,
# hides common secrets, and replaces your home folder with ~.
s/\e\[[0-9;?]*[ -\/]*[@-~]//g;
s/\e\][^\a]*\a//g;
s/\r//g;
s/\^D\x08+//g;
$_ = "" if /^Script (started|done) on/;
s/\bgh[pousr]_[A-Za-z0-9]{20,}/[redacted-token]/g;
s/\bgithub_pat_[A-Za-z0-9_]{20,}/[redacted-token]/g;
s/\bsk-[A-Za-z0-9_-]{20,}/[redacted-token]/g;
s/(Bearer\s+)[A-Za-z0-9._~+\/=-]{16,}/$1\[redacted-token]/gi;
s/((?:EXPO|GH|GITHUB|NPM|APPLE|ASC)[A-Z_]*(?:TOKEN|PASSWORD|SECRET|KEY)=)\S+/$1\[redacted]/g;
s/\Q$ENV{HOME}\E/~/g if $ENV{HOME};

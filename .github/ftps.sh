set -eu

: "${FTP_HOST:?FTP_HOST repository secret is missing or empty}"
: "${FTP_USERNAME:?FTP_USERNAME repository secret is missing or empty}"
: "${LFTP_PASSWORD:?FTP_PASSWORD repository secret is missing or empty}"

lftp --norc -c "
    set cmd:fail-exit true
    set net:max-retries 1
    set net:timeout 15
    set ftp:ssl-allow true
    set ftp:ssl-auth TLS
    set ftp:ssl-force true
    set ftp:ssl-protect-data true
    set ftp:ssl-protect-list true
    set ssl:verify-certificate true
    set ssl:check-hostname true
    open --user \"${FTP_USERNAME}\" --env-password -p 21 \"ftp://${FTP_HOST}\"
    cls -1 > /dev/null

    set xfer:use-temp-file true
    set xfer:temp-file-name *.tmp
    set xfer:make-backup true
    set xfer:backup-suffix .deploy-backup-%Y%m%d%H%M%S
    set xfer:keep-backup false
    $1
    bye
"

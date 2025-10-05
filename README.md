# google-contacts-dl

Download your Google Contacts to a JSON file.

## Setup

1. Create OAuth2 credentials in [Google Cloud Console](https://console.cloud.google.com/)
2. Enable the People API
3. Add the scope `https://www.googleapis.com/auth/contacts.readonly`
3. Download `credentials.json`

## Usage

```bash
node main.js [options]
```

### Options

```
-c, --credentials <file>  credentials file path (default: credentials.json)
-t, --token <file>        token file path (default: token.json)
-o, --output <file>       output file path (default: contacts.json)
-V, --version             output the version number
-h, --help                display help
```

### First Run

On first run, you'll be prompted to authorize the app:

1. Open the displayed authorization URL
2. Sign in and authorize
3. Copy the code from the redirect URL
4. Paste it when prompted

The token is saved for future runs (as `token.json` by default).

## Output

JSON file with your contacts and metadata (as `contacts.json` by default):

```json
{
  "source": "google-contacts-dl",
  "version": 1,
  "date": "2025-10-05T...",
  "contacts": [...]
}
```

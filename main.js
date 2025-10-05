#!/usr/bin/env node

import { program } from 'commander'
import { google } from 'googleapis'
import fs from 'fs'
import path from 'path'
import { oauth2 } from 'googleapis/build/src/apis/oauth2/index.js'


const SOURCE = 'google-contacts-dl'
const VERSION = 1

const DEFAULT_PATH_OUTPUT = 'contacts.json'
const DEFAULT_PATH_TOKEN = 'token.json'
const DEFAULT_PATH_CREDENTIALS = 'credentials.json'

const SCOPES = ['https://www.googleapis.com/auth/contacts.readonly']


function createClient(credentialsPath) {
  console.error(`Using credentials from '${credentialsPath}'`)

  const credentials = JSON.parse(fs.readFileSync(credentialsPath))
  const { client_secret, client_id, redirect_uris } = credentials.web

  return new google.auth.OAuth2(client_id, client_secret, redirect_uris[0])
}


async function authorizeClient(client, tokenPath) {
  let token

  if (fs.existsSync(tokenPath)) {
    console.error(`Using token from '${tokenPath}'`)
    token = JSON.parse(fs.readFileSync(tokenPath))

  } else {
    token = await obtainToken(client, tokenPath)

    console.error(`Saving token to '${tokenPath}'`)
    fs.writeFileSync(tokenPath, JSON.stringify(token))
  }

  client.setCredentials(token)
}


async function obtainToken(client) {
  const code = await askForCode(client)
  const token = await requestToken(client, code)

  return token
}


async function requestToken(client, code) {
  console.error("Requesting token...")

  const tokenRes = await client.getToken(code)
  return tokenRes.tokens
}


async function askForCode(client) {
  const authUrl = client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
  })

  console.error("> Open ", authUrl)
  console.error("> Enter authorization code (see redirect URL):")

  const code = await new Promise((resolve) => {
    process.stdin.resume()
    process.stdin.setEncoding('utf8')
    process.stdin.on('data', (data) => resolve(data.trim()))
  })

  // Depending on how it was copied, it may be URL-encoded (will contain '%2F' instead of '/'):
  if (code.includes('%2F')) {
    return decodeURIComponent(code)
  } else {
    return code
  }
}

async function downloadContacts(auth, outputPath) {
  console.error(`Downloading contacts to '${outputPath}'`)

  const service = google.people({ version: 'v1', auth })

  try {
    const response = await service.people.connections.list({
      resourceName: 'people/me',
      pageSize: 1000,
      personFields: [
        'names',
        'emailAddresses',
        'phoneNumbers',
        'organizations',
        'addresses',
        'birthdays',
        'metadata',
        'photos',
      ].join(',')
    })

    const connections = response.data.connections || []
    console.error(`Found ${connections.length} contacts`)

    const output = {
      source: SOURCE,
      version: VERSION,
      date: new Date().toISOString(),
      connections
    }

    const outputString = JSON.stringify(output, null, 2)

    console.error(`Saving contacts to '${outputPath}'`)
    fs.writeFileSync(outputPath, outputString)

  } catch (error) {
    console.error('Error downloading contacts:', error)
  }
}


async function main() {
  program
    .name('google-contacts-dl')
    .description('Download your Google Contacts to a JSON file')
    .version(VERSION.toString())
    .option('-c, --credentials <file>', 'credentials file path', DEFAULT_PATH_CREDENTIALS)
    .option('-t, --token <file>', 'token file path', DEFAULT_PATH_TOKEN)
    .option('-o, --output <file>', 'output file path', DEFAULT_PATH_OUTPUT)
    .parse()

  const options = program.opts()
  const credentialsPath = options.credentials
  const tokenPath = options.token
  const outputPath = options.output

  // Check if credentials exist
  if (!fs.existsSync(credentialsPath)) {
    console.error(`Credentials file not found: ${credentialsPath}`)
    console.log('Please download your OAuth2 credentials from Google Cloud Console')
    process.exit(1)
  }

  try {
    const client = createClient(credentialsPath)
    await authorizeClient(client, tokenPath)

    await downloadContacts(client, outputPath)

  } catch (error) {
    console.error(error)
    process.exit(1)
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main()
}
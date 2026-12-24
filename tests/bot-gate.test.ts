/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test'
import { isBotRequest } from '../src/lib/bot-gate'

describe('isBotRequest', () => {
  test('returns true for browserless and crawler agents', () => {
    const botAgents = [
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/124.0.0.0 Safari/537.36',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.0; +https://openai.com/gptbot)',
      'Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Selenium/4.0 Chrome/131.0.0.0 Safari/537.36',
      'python-requests/2.32.3',
      'Scrapy/2.11.2 (+https://scrapy.org)',
    ]

    for (const ua of botAgents) {
      expect(isBotRequest({ headers: { 'user-agent': ua } })).toBe(true)
      expect(isBotRequest({ headers: new Headers({ 'user-agent': ua }) })).toBe(true)
    }
  })

  test('returns false for normal browser user agents', () => {
    const browserAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    ]

    for (const ua of browserAgents) {
      expect(isBotRequest({ headers: { 'user-agent': ua } })).toBe(false)
      expect(isBotRequest({ headers: new Headers({ 'user-agent': ua }) })).toBe(false)
    }
  })

  test('returns false when there is no user agent', () => {
    expect(isBotRequest({ headers: {} })).toBe(false)
    expect(isBotRequest({ headers: { 'user-agent': '' } })).toBe(false)
    expect(isBotRequest({ headers: new Headers() })).toBe(false)
    expect(isBotRequest({})).toBe(false)
  })
})

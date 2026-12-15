# Keep Paris Market AI updated automatically

Your website is static, but the homepage now reads `projects/paris-market-ai/data.json`
every time someone opens it. So "live" just means: publish a fresh data.json every weekday.
That has to happen on your Mac, because Mistral runs there through Ollama.

## Set it up (10 minutes, once)

1. Open `publish-paris-market-ai.sh` and fill in the 4 settings at the top.
2. Copy it to `~/bin/` and test it by hand:
   ```
   mkdir -p ~/bin && cp publish-paris-market-ai.sh ~/bin/ && chmod +x ~/bin/publish-paris-market-ai.sh
   ~/bin/publish-paris-market-ai.sh ; tail -30 ~/Library/Logs/paris-market-ai.log
   ```
3. In `com.g11sharma.parismarketai.plist`, put your Mac user name in the path, then:
   ```
   cp com.g11sharma.parismarketai.plist ~/Library/LaunchAgents/
   launchctl load ~/Library/LaunchAgents/com.g11sharma.parismarketai.plist
   ```
4. Cloudflare Pages is linked to github.com/g11sharma/portfolio, so every push redeploys
   within a minute. Nothing else to do.

## Good to know
- The Mac has to be on (asleep is fine: it runs when it wakes) and logged in.
  To wake it on its own: System Settings > Battery/Energy > Schedule, wake at 07:35 on weekdays.
- If a run fails, nothing is published, and the homepage shows the last good brief marked
  "not updated since". The log is at `~/Library/Logs/paris-market-ai.log`.
- To stop it: `launchctl unload ~/Library/LaunchAgents/com.g11sharma.parismarketai.plist`

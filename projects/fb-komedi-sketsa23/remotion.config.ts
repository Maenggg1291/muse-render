import { Config } from '@remotion/cli/config';

// Short #05: paksa mode multi-proses — --single-process (default Linux)
// membuat Chrome headless-shell SIGTRAP di VM ini saat memori ketat.
Config.setChromiumMultiProcessOnLinux(true);

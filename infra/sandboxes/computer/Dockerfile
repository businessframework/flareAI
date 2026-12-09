FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    xvfb \
    x11vnc \
    fluxbox \
    xterm \
    xdotool \
    x11-utils \
    x11-xserver-utils \
    imagemagick \
    novnc \
    websockify \
    python3 \
    ca-certificates \
    procps \
    bash \
    chromium \
    fonts-liberation \
    fonts-dejavu-core \
    dbus-x11 \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /etc/rakazo/fluxbox \
  && printf '%s\n' '#!/bin/sh' 'exec xsetroot -solid "#111113" "$@"' > /usr/bin/fbsetbg \
  && chmod +x /usr/bin/fbsetbg \
  && ln -sfn /bin/true /usr/bin/xmessage
ENV DISPLAY=:1
ENV HOME=/home/rakazo
WORKDIR /home/rakazo
COPY start.sh /usr/local/bin/rakazo-computer
COPY rakazo-browser /usr/local/bin/rakazo-browser
COPY fluxbox.init /etc/rakazo/fluxbox/init
COPY fluxbox.apps /etc/rakazo/fluxbox/apps
COPY fluxbox.menu /etc/rakazo/fluxbox/menu
COPY embed.html /usr/share/novnc/embed.html
RUN chmod +x /usr/local/bin/rakazo-computer /usr/local/bin/rakazo-browser
# Run the desktop as an unprivileged user [SEC-SEMGREP-FIX-RULES]. Nothing in start.sh needs root
# (Xvfb :1, fluxbox, chromium --no-sandbox, x11vnc on 127.0.0.1:5900, websockify on :6080).
# uid/gid 1000 matches the api's `node` user, which creates each bot's home on the host
# (computer-lifecycle mkdir) and which data-init chowns /data to. /tmp/.X11-unix is
# pre-created root-owned 1777, the way Xvfb expects it.
RUN useradd --uid 1000 --user-group --no-create-home --home-dir /home/rakazo --shell /bin/bash rakazo \
  && install -d -o rakazo -g rakazo /home/rakazo \
  && install -d -m 1777 /tmp/.X11-unix
EXPOSE 6080 6081 6082 6083 6084 6085 6086 6087 6088 6089 6090 6091 6092 6093 6094 6095
USER rakazo
CMD ["/usr/local/bin/rakazo-computer"]

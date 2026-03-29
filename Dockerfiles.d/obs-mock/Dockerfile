FROM debian:bookworm-slim

RUN apt-get update -y && apt-get install -y --no-install-recommends ca-certificates curl xz-utils \
    && rm -rf /var/lib/apt/lists/*

ARG OBS_MOCK_VERSION=0.1.3
ARG TARGETARCH

RUN set -eux; \
    case "${TARGETARCH}" in \
      amd64) arch="x86_64-unknown-linux-gnu" ;; \
      arm64) arch="aarch64-unknown-linux-gnu" ;; \
      *) echo "Unsupported architecture: ${TARGETARCH}" && exit 1 ;; \
    esac; \
    curl -fsSL "https://github.com/mazgi/obs-mock/releases/download/v${OBS_MOCK_VERSION}/obs-mock-${arch}.tar.xz" \
      | tar -xJf - -C /usr/local/bin --strip-components=1; \
    chmod +x /usr/local/bin/obs-mock

EXPOSE 4455

ENTRYPOINT ["obs-mock"]

# setup-meilisearch

The missing action for Meilisearch :tada:

- Simpler than containers
- Works on Linux, Mac, and Windows
- Supports different versions

Inspired by [setup-elasticsearch](https://github.com/ankane/setup-elasticsearch).

## Getting Started

Add it as a step to your workflow

```yml
      - uses: your-org/setup-meilisearch@v1
```

This downloads the latest Meilisearch, starts it on `127.0.0.1:7700`, and waits for `/health` to report `available`.

After the step runs, `MEILISEARCH_URL` is set in the environment for following steps.

## Versions

Specify a version (defaults to the latest)

```yml
      - uses: your-org/setup-meilisearch@v1
        with:
          meilisearch-version: 1.45.2
```

Supports the bare major (`1`), `latest`, and full versions (`1.45.2`, etc).

## Options

Set a master key (enables API key authentication)

```yml
      - uses: your-org/setup-meilisearch@v1
        with:
          master-key: aSampleMasterKey
```

When set, `MEILI_MASTER_KEY` is also exported to the environment for following steps.

Disable analytics (telemetry) — enabled by default

```yml
      - uses: your-org/setup-meilisearch@v1
        with:
          no-analytics: 'false'  # to re-enable analytics
```

## Caching [experimental]

Add a step to your workflow **before** the `setup-meilisearch` one

```yml
      - uses: actions/cache@v4
        with:
          path: ~/meilisearch
          key: ${{ runner.os }}-meilisearch-${{ matrix.meilisearch-version }}
```

## Contributing

Everyone is encouraged to help improve this project. Here are a few ways you can help:

- Report bugs
- Fix bugs and submit pull requests
- Write, clarify, or fix documentation
- Suggest or add new features

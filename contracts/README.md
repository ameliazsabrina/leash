# contracts

Gno code for Leash. Full guide: [../docs/contracts.md](../docs/contracts.md).

| Path | Package path | What |
|---|---|---|
| `p/allowance/` | `gno.land/p/leashdev/allowance` | Pure period math (window roll, caps). Importable by any realm. |
| `r/lshusd/` | `gno.land/r/leashdev/lshusd` | Leash Test USD (`lshUSD`), the demo GRC20. Faucet only, no value (D-020). |
| `r/leash/v1/` | `gno.land/r/leashdev/leash/v1` | The vault realm: deposits, allowances, `Spend`, `Render`. |

`leashdev` is a placeholder namespace. Replace it everywhere once ours is registered on Onyx.

```bash
gno test ./...                                # unit tests + filetests (*_filetest.gno)
gnodev ./p/allowance ./r/lshusd ./r/leash/v1  # local chain + gnoweb at http://localhost:8888
```

Filetests for the realm go next to it as `r/leash/v1/z<n>_<name>_filetest.gno`, one per path. See the test list in the guide.

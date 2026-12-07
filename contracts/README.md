# contracts

Gno code for Leash. Full guide: [../docs/contracts.md](../docs/contracts.md).

| Path | Package path | What |
|---|---|---|
| `p/allowance/` | `gno.land/p/nym-leash001/allowance` | Pure period math (window roll, caps). Importable by any realm. |
| `r/lshusd/` | `gno.land/r/nym-leash001/lshusd` | Leash Test USD (`lshUSD`), the demo GRC20. Faucet only, no value (D-020). |
| `r/leash/v2/` | `gno.land/r/nym-leash001/leash/v2` | The vault realm: deposits, allowances, `Spend`, `Render`. |

`nym-leash001` is our namespace, registered on Onyx to the `leash-deployer` address (D-014).

```bash
gno test ./...                                # unit tests + filetests (*_filetest.gno)
gnodev ./p/allowance ./r/lshusd ./r/leash/v2  # local chain + gnoweb at http://localhost:8888
```

Filetests for the realm go next to it as `r/leash/v2/z<n>_<name>_filetest.gno`, one per path. See the test list in the guide.

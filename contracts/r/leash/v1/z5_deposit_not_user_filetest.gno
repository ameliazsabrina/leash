// PKGPATH: gno.land/r/leashdev/test

package test

import (
	"chain"
	"testing"

	leash "gno.land/r/leashdev/leash/v1"
)

func main(cur realm) {
	vault := chain.PackageAddress("gno.land/r/leashdev/leash/v1")
	testing.IssueCoins(vault, chain.Coins{{"ugnot", 500}})
	testing.SetOriginSend(chain.Coins{{"ugnot", 500}})
	leash.Deposit(cross(cur))
}

// Error:
// ErrNotUser: must be called directly by a user account

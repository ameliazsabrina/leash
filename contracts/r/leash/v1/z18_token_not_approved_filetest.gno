// PKGPATH: gno.land/r/leashdev/test

package test

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	leash "gno.land/r/leashdev/leash/v1"
	"gno.land/r/leashdev/lshusd"
)

func main(cur realm) {
	alice := testutils.TestAddress("alice")
	testing.SetRealm(testing.NewUserRealm(alice))
	lshusd.Faucet(cross(cur))
	leash.DepositToken(cross(cur), lshusd.Key, 1)
}

// Error:
// insufficient allowance

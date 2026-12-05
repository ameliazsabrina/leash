// PKGPATH: gno.land/r/leashdev/test

package test

import (
	"chain"
	"testing"

	"gno.land/p/nt/testutils/v0"
	leash "gno.land/r/leashdev/leash/v1"
)

func main(cur realm) {
	alice := testutils.TestAddress("alice")
	testing.SetOriginSend(chain.Coins{{"foo", 100}, {"ugnot", 100}})
	testing.SetRealm(testing.NewUserRealm(alice))
	leash.Deposit(cross(cur))
}

// Error:
// ErrBadDenom: only ugnot can be deposited

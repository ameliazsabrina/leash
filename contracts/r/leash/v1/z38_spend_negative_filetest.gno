// PKGPATH: gno.land/r/leashdev/test

package test

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	leash "gno.land/r/leashdev/leash/v1"
)

func main(cur realm) {
	agent := testutils.TestAddress("agent")
	shop := testutils.TestAddress("shop")
	testing.SetRealm(testing.NewUserRealm(agent))
	leash.Spend(cross(cur), "ugnot", shop, -1, "", 0)
}

// Error:
// ErrInvalidAmount: amount must be positive

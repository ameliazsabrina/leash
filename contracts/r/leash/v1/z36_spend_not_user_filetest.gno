// PKGPATH: gno.land/r/leashdev/test

package test

import (
	"gno.land/p/nt/testutils/v0"
	leash "gno.land/r/leashdev/leash/v1"
)

func main(cur realm) {
	shop := testutils.TestAddress("shop")
	leash.Spend(cross(cur), "ugnot", shop, 100, "", 0)
}

// Error:
// ErrNotUser: must be called directly by a user account

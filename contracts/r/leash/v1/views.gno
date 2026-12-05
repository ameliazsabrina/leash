package leash

// GetBalance returns owner's vault balance in base units. tokenKey is "ugnot" or a key from the token list.
func GetBalance(owner address, tokenKey string) int64 {
	if tokenKey != ugnot {
		mustToken(tokenKey)
	}
	return balanceOf(owner, tokenKey)
}

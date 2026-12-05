package leash

func Render(path string) string {
	switch path {
	case "":
		return "# Leash\n\nAn agent spending-limit vault on Gno.land.\n\n_Under construction._\n"
	default:
		return "# Not found\n\nUnknown page: `" + path + "`\n"
	}
}

export ZENV_LOADED=1

export GARAGE_CONFIG_FILE="./garage.toml"

alias garage="RUST_LOG=garage=warn garage --config $GARAGE_CONFIG_FILE"


export ZENV_SCRIPT_DIR="$PWD/zenv/scripts"

make_alias() {
  local alias_name="$1"
  local script_path="$ZENV_SCRIPT_DIR/$alias_name"
  alias "$alias_name"="$script_path"
}

alias_list=(
  "run.sh"
  "setup_garage.sh"
  "test.sh"
  "commit"
  "clean.sh",
  "run_s3.sh"
)

for alias_name in "${alias_list[@]}"; do
  make_alias "$alias_name"
done


alias ./run.sh="$ZENV_SCRIPT_DIR/run.sh"
alias ./setup_garage.sh="$ZENV_SCRIPT_DIR/setup_garage.sh"
alias ./test.sh="$ZENV_SCRIPT_DIR/test.sh"
alias ./run_s3.sh="$ZENV_SCRIPT_DIR/run_s3.sh"

alias ./commit="$ZENV_SCRIPT_DIR/commit"
alias ./clean.sh="$ZENV_SCRIPT_DIR/clean.sh"



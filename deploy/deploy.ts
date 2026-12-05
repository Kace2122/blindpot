import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedBlindPot = await deploy("BlindPot", {
    from: deployer,
    log: true,
  });

  console.log(`BlindPot contract: `, deployedBlindPot.address);
};
export default func;
func.id = "deploy_blindPot"; // id required to prevent reexecution
func.tags = ["BlindPot"];

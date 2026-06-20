import { Link } from "react-router-dom";

export default function Sidebar({
    collapsed
}) {

    return (

        <div
            style={{
                width: collapsed
                    ? "70px"
                    : "220px",

                transition: "0.3s",

                background: "#f4f4f4",

                height: "100vh",

                padding: "20px"
            }}
        >

            {!collapsed && (
                <h2>
                    SmartPharmacy
                </h2>
            )}

            <ul
                style={{
                    listStyle: "none",
                    padding: 0
                }}
            >

                <li>
                    <Link to="/">
                        {collapsed
                            ? "D"
                            : "Dashboard"}
                    </Link>
                </li>

                <li>
                    <Link to="/inventory">
                        {collapsed
                            ? "I"
                            : "Inventory"}
                    </Link>
                </li>

                <li>
                    <Link to="/sales">
                        {collapsed
                            ? "S"
                            : "Sales"}
                    </Link>
                </li>

                <li>
                    <Link to="/purchases">
                        {collapsed
                            ? "P"
                            : "Purchases"}
                    </Link>
                </li>

                <li>
                    <Link to="/reports">
                        {collapsed
                            ? "R"
                            : "Reports"}
                    </Link>
                </li>

                <li>
                    <Link to="/users">
                        {collapsed
                            ? "U"
                            : "Users"}
                    </Link>
                </li>

            </ul>

        </div>

    );

}
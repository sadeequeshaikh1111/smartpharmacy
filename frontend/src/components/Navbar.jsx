export default function Navbar({
    collapsed,
    setCollapsed
}) {

    return (

        <div
            style={{
                height: "60px",
                borderBottom: "1px solid #ddd",
                display: "flex",
                alignItems: "center",
                padding: "0 20px"
            }}
        >

            <button
                onClick={() =>
                    setCollapsed(!collapsed)
                }
            >
                ☰
            </button>

            <h3
                style={{
                    marginLeft: "15px"
                }}
            >
                SmartPharmacy nav
            </h3>

        </div>

    );

}